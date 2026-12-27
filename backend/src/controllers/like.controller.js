import mongoose from "mongoose";
import { Likes } from "../models/likes.model.js";
import { Video } from "../models/video.model.js";
import { Comments } from "../models/comments.model.js";
import { Tweets } from "../models/tweets.model.js";
import { ApiError } from "../utils/apiError.js";
import { apiResponse } from "../utils/apiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import { delCachePattern } from "../utils/cache.js";

const toggleLikeByField = async ({ field, id, Model, label, userId, res }) => {
    if (!mongoose.isValidObjectId(id)) {
        throw new ApiError(400, `Invalid ${label} ID`);
    }

    const targetExists = await Model.exists({ _id: id });
    if (!targetExists) {
        throw new ApiError(404, `${label} not found`);
    }

    const existingLike = await Likes.findOne({
        [field]: id,
        likedBy: userId,
    });

    if (existingLike) {
        await Likes.findByIdAndDelete(existingLike._id);
        if (field === "tweet") await delCachePattern("tweets:");
        return res
            .status(200)
            .json(new apiResponse(200, { isLiked: false }, `${label} unliked successfully`));
    }

    await Likes.create({
        [field]: id,
        likedBy: userId,
    });

    if (field === "tweet") await delCachePattern("tweets:");

    return res
        .status(200)
        .json(new apiResponse(200, { isLiked: true }, `${label} liked successfully`));
};

const toggleVideoLike = asyncHandler(async (req, res) => {
    const { videoId } = req.params;
    return toggleLikeByField({
        field: "video",
        id: videoId,
        Model: Video,
        label: "Video",
        userId: req.user._id,
        res,
    });
});

const toggleCommentLike = asyncHandler(async (req, res) => {
    const { commentId } = req.params;
    return toggleLikeByField({
        field: "comment",
        id: commentId,
        Model: Comments,
        label: "Comment",
        userId: req.user._id,
        res,
    });
});

const toggleTweetLike = asyncHandler(async (req, res) => {
    const { tweetId } = req.params;
    return toggleLikeByField({
        field: "tweet",
        id: tweetId,
        Model: Tweets,
        label: "Tweet",
        userId: req.user._id,
        res,
    });
});

const getLikedVideos = asyncHandler(async (req, res) => {
    const likedVideos = await Likes.aggregate([
        {
            $match: {
                likedBy: new mongoose.Types.ObjectId(req.user._id),
                video: { $exists: true, $ne: null },
            },
        },
        {
            $lookup: {
                from: "videos",
                localField: "video",
                foreignField: "_id",
                as: "video",
                pipeline: [
                    {
                        $lookup: {
                            from: "users",
                            localField: "owner",
                            foreignField: "_id",
                            as: "owner",
                            pipeline: [
                                {
                                    $project: {
                                        userName: 1,
                                        fullname: 1,
                                        avatar: 1,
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
                ],
            },
        },
        {
            $unwind: "$video",
        },
        {
            $replaceRoot: {
                newRoot: "$video",
            },
        },
    ]);

    return res
        .status(200)
        .json(new apiResponse(200, likedVideos, "Liked videos fetched successfully"));
});

export { toggleCommentLike, toggleTweetLike, toggleVideoLike, getLikedVideos };
