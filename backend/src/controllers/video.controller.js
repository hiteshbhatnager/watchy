import asyncHandler from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import { Video } from "../models/video.model.js";
import { User } from "../models/user.model.js";
import { Likes } from "../models/likes.model.js";
import { Comments } from "../models/comments.model.js";
import { Subscription } from "../models/subscription.model.js";
import { Playlist } from "../models/playlist.model.js";
import {
    uploadOnCloudinary,
    deleteFileFromCloudinary,
    deleteLocalFile,
} from "../utils/cloudinary.js";
import { v2 as cloudinary } from "cloudinary";
import { apiResponse } from "../utils/apiResponse.js";
import { delCachePattern, getCache, setCache } from "../utils/cache.js";
import { escapeRegex } from "../middleware/security.middleware.js";
import mongoose from "mongoose";

const getAllVideos = asyncHandler(async (req, res) => {
    const {
        page = 1,
        limit = 10,
        query,
        sortBy = "createdAt",
        sortType = "desc",
        userId,
    } = req.query;

    const matchStage = {};

    if (query?.trim()) {
        const safeRegex = escapeRegex(query.trim());
        matchStage.$or = [
            { title: { $regex: safeRegex, $options: "i" } },
            { description: { $regex: safeRegex, $options: "i" } },
        ];
    }

    if (userId) {
        if (!mongoose.isValidObjectId(userId)) {
            throw new ApiError(400, "Invalid user ID");
        }
        matchStage.owner = new mongoose.Types.ObjectId(userId);
        if (!req.user || userId !== req.user._id.toString()) {
            matchStage.isPublish = true;
        }
    } else {
        matchStage.isPublish = true;
    }

    const allowedSortFields = ["createdAt", "views", "duration", "title"];
    const sortField = allowedSortFields.includes(sortBy) ? sortBy : "createdAt";
    const sortDirection = sortType === "asc" ? 1 : -1;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const isOwnerView = Boolean(userId && req.user && userId === req.user._id.toString());
    const cacheKey = isOwnerView
        ? null
        : `videos:list:${pageNum}:${limitNum}:${query || ""}:${sortField}:${sortDirection}:${userId || "all"}`;

    if (cacheKey) {
        const cached = await getCache(cacheKey);
        if (cached) {
            return res
                .status(200)
                .json(new apiResponse(200, cached, "Successfully fetched videos"));
        }
    }

    const aggregate = Video.aggregate([
        { $match: matchStage },
        {
            $lookup: {
                from: "users",
                localField: "owner",
                foreignField: "_id",
                as: "owner",
                pipeline: [
                    {
                        $project: {
                            avatar: 1,
                            userName: 1,
                            fullname: 1,
                        },
                    },
                ],
            },
        },
        {
            $addFields: {
                owner: { $first: "$owner" },
            },
        },
        { $sort: { [sortField]: sortDirection } },
    ]);

    const result = await Video.aggregatePaginate(aggregate, {
        page: pageNum,
        limit: limitNum,
    });

    if (cacheKey) {
        await setCache(cacheKey, result, 45);
    }

    return res
        .status(200)
        .json(new apiResponse(200, result, "Successfully fetched videos"));
});

const uploadVideo = asyncHandler(async (req, res) => {
    const title = req.body.title;
    const description = req.body.description ?? req.body.discription;
    const isPublish = req.body.isPublish;

    const localVideoPath = req.files?.video?.[0]?.path || req.files?.Video?.[0]?.path;
    const localThumbnailPath =
        req.files?.thumbnail?.[0]?.path || req.files?.Thumbnail?.[0]?.path;

    if (!title?.trim() || !description?.trim()) {
        deleteLocalFile(localVideoPath);
        deleteLocalFile(localThumbnailPath);
        throw new ApiError(400, "Title and description are required to upload a video");
    }

    if (!localVideoPath) {
        deleteLocalFile(localThumbnailPath);
        throw new ApiError(400, "Video file is required");
    }

    const video = await uploadOnCloudinary(localVideoPath);
    if (!video?.url) {
        deleteLocalFile(localThumbnailPath);
        throw new ApiError(500, "Error uploading video to Cloudinary");
    }

    let thumbnailUrl = "";
    let thumbnailPublicId = "";

    if (localThumbnailPath) {
        const thumbnail = await uploadOnCloudinary(localThumbnailPath, { isImage: true });
        if (!thumbnail?.url) {
            await deleteFileFromCloudinary(video.public_id, "video");
            throw new ApiError(500, "Error uploading thumbnail to Cloudinary");
        }
        thumbnailUrl = thumbnail.url;
        thumbnailPublicId = thumbnail.public_id || "";
    } else {
        // Auto-capture the first frame (0s) of the uploaded video as a WebP thumbnail
        thumbnailUrl = cloudinary.url(video.public_id, {
            resource_type: "video",
            format: "webp",
            secure: true,
            transformation: [{ start_offset: "0" }, { quality: "auto" }],
        });
    }

    const publishFlag =
        isPublish === undefined
            ? true
            : isPublish === "false"
              ? false
              : Boolean(isPublish);

    const createdVideo = await Video.create({
        title: title.trim(),
        description: description.trim(),
        isPublish: publishFlag,
        videoFile: video.url,
        videoPublicId: video.public_id,
        thumbnail: thumbnailUrl,
        thumbnailPublicId,
        duration: video.duration || 0,
        owner: req.user._id,
    });

    await delCachePattern("videos:");

    return res
        .status(201)
        .json(new apiResponse(201, createdVideo, "Video uploaded successfully"));
});

const getVideoById = asyncHandler(async (req, res) => {
    const { videoId } = req.params;

    if (!mongoose.isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid video ID");
    }

    const video = await Video.findByIdAndUpdate(
        videoId,
        { $inc: { views: 1 } },
        { new: true }
    ).populate("owner", "userName fullname avatar");

    if (!video) {
        throw new ApiError(404, "Video does not exist");
    }

    if (
        !video.isPublish &&
        video.owner?._id?.toString() !== req.user?._id?.toString()
    ) {
        throw new ApiError(403, "This video is private");
    }

    if (req.user?._id) {
        await User.findByIdAndUpdate(req.user._id, {
            $pull: { watchHistory: video._id },
        });
        await User.findByIdAndUpdate(req.user._id, {
            $push: { watchHistory: { $each: [video._id], $position: 0 } },
        });
    }

    const ownerId = video.owner?._id || video.owner;

    const [likesCount, isLikedDoc, subscribersCount, isSubscribedDoc] =
        await Promise.all([
            Likes.countDocuments({ video: video._id }),
            req.user?._id
                ? Likes.exists({ video: video._id, likedBy: req.user._id })
                : null,
            ownerId ? Subscription.countDocuments({ channel: ownerId }) : 0,
            req.user?._id && ownerId
                ? Subscription.exists({
                      channel: ownerId,
                      subscriber: req.user._id,
                  })
                : null,
        ]);

    return res.status(200).json(
        new apiResponse(
            200,
            {
                ...video.toObject(),
                likesCount,
                isLiked: Boolean(isLikedDoc),
                subscribersCount,
                isSubscribed: Boolean(isSubscribedDoc),
            },
            "Video fetched successfully"
        )
    );
});

const updateVideo = asyncHandler(async (req, res) => {
    const { videoId } = req.params;
    const title = req.body.title;
    const description = req.body.description ?? req.body.discription;
    const thumbnailLocalPath = req.file?.path;

    if (!mongoose.isValidObjectId(videoId)) {
        deleteLocalFile(thumbnailLocalPath);
        throw new ApiError(400, "Invalid video ID");
    }

    const video = await Video.findById(videoId);

    if (!video) {
        deleteLocalFile(thumbnailLocalPath);
        throw new ApiError(404, "Video not found");
    }

    if (video.owner.toString() !== req.user._id.toString()) {
        deleteLocalFile(thumbnailLocalPath);
        throw new ApiError(403, "You are not authorized to update this video");
    }

    if (!title?.trim() && !description?.trim() && !thumbnailLocalPath) {
        throw new ApiError(400, "At least one field (title, description, thumbnail) is required");
    }

    if (title?.trim()) video.title = title.trim();
    if (description?.trim()) video.description = description.trim();

    if (thumbnailLocalPath) {
        const uploadedThumb = await uploadOnCloudinary(thumbnailLocalPath, { isImage: true });
        if (!uploadedThumb?.url) {
            throw new ApiError(500, "Error uploading thumbnail");
        }
        const oldThumbRef = video.thumbnailPublicId || video.thumbnail;
        video.thumbnail = uploadedThumb.url;
        video.thumbnailPublicId = uploadedThumb.public_id;
        if (oldThumbRef) {
            await deleteFileFromCloudinary(oldThumbRef, "image");
        }
    }

    await video.save();
    await delCachePattern("videos:");

    return res
        .status(200)
        .json(new apiResponse(200, video, "Video updated successfully"));
});

const deleteVideo = asyncHandler(async (req, res) => {
    const { videoId } = req.params;

    if (!mongoose.isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid video ID");
    }

    const video = await Video.findById(videoId);

    if (!video) {
        throw new ApiError(404, "Video not found");
    }

    const isPrivileged = ["admin", "moderator"].includes(req.user.role);
    if (video.owner?.toString() !== req.user._id.toString() && !isPrivileged) {
        throw new ApiError(403, "You are not authorized to delete this video");
    }

    await Promise.all([
        deleteFileFromCloudinary(video.videoPublicId || video.videoFile, "video"),
        deleteFileFromCloudinary(video.thumbnailPublicId || video.thumbnail, "image"),
        Likes.deleteMany({ video: video._id }),
        Comments.deleteMany({ video: video._id }),
        Playlist.updateMany({ videos: video._id }, { $pull: { videos: video._id } }),
        User.updateMany({ watchHistory: video._id }, { $pull: { watchHistory: video._id } }),
        Video.findByIdAndDelete(videoId),
    ]);

    await delCachePattern("videos:");

    return res
        .status(200)
        .json(new apiResponse(200, {}, "Video deleted successfully"));
});

const togglePublishStatus = asyncHandler(async (req, res) => {
    const { videoId } = req.params;

    if (!mongoose.isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid video ID");
    }

    const video = await Video.findById(videoId);

    if (!video) {
        throw new ApiError(404, "Video not found");
    }

    if (video.owner.toString() !== req.user._id.toString()) {
        throw new ApiError(403, "You are not authorized to modify this video");
    }

    video.isPublish = !video.isPublish;
    await video.save();
    await delCachePattern("videos:");

    return res
        .status(200)
        .json(new apiResponse(200, video, "Video publish status updated"));
});

export {
    getAllVideos,
    uploadVideo,
    getVideoById,
    updateVideo,
    deleteVideo,
    togglePublishStatus,
};
