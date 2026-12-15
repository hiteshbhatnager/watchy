import asyncHandler from "../utils/asyncHandler.js";
import { apiResponse } from "../utils/apiResponse.js";
import { ApiError } from "../utils/apiError.js";
import { Comments } from "../models/comments.model.js";
import { Video } from "../models/video.model.js";
import { Likes } from "../models/likes.model.js";
import mongoose from "mongoose";

const getAllComment = asyncHandler(async (req, res) => {
    const { videoId } = req.params;
    const page = Math.max(1, parseInt(req.query.page ?? req.query.pages, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));

    if (!mongoose.isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid video ID");
    }

    const aggregate = Comments.aggregate([
        {
            $match: {
                video: new mongoose.Types.ObjectId(videoId),
            },
        },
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
            $lookup: {
                from: "likes",
                localField: "_id",
                foreignField: "comment",
                as: "likes",
            },
        },
        {
            $addFields: {
                owner: { $first: "$owner" },
                likesCount: { $size: "$likes" },
                isLiked: {
                    $cond: {
                        if: {
                            $in: [
                                new mongoose.Types.ObjectId(req.user?._id),
                                "$likes.likedBy",
                            ],
                        },
                        then: true,
                        else: false,
                    },
                },
            },
        },
        {
            $project: {
                likes: 0,
            },
        },
        { $sort: { createdAt: -1 } },
    ]);

    const comments = await Comments.aggregatePaginate(aggregate, { page, limit });

    return res
        .status(200)
        .json(new apiResponse(200, comments, "Comments fetched successfully"));
});

const addComment = asyncHandler(async (req, res) => {
    const { content } = req.body;
    const { videoId } = req.params;

    if (!mongoose.isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid video ID");
    }

    if (!content?.trim()) {
        throw new ApiError(400, "Comment content is required");
    }

    const videoExists = await Video.exists({ _id: videoId });
    if (!videoExists) {
        throw new ApiError(404, "Video not found");
    }

    const comment = await Comments.create({
        content: content.trim(),
        video: videoId,
        owner: req.user._id,
    });

    const createdComment = await Comments.findById(comment._id).populate(
        "owner",
        "userName fullname avatar"
    );

    if (!createdComment) {
        throw new ApiError(500, "Error while adding comment");
    }

    return res
        .status(201)
        .json(new apiResponse(201, createdComment, "Comment added successfully"));
});

const editComment = asyncHandler(async (req, res) => {
    const { commentId } = req.params;
    const { content } = req.body;

    if (!mongoose.isValidObjectId(commentId)) {
        throw new ApiError(400, "Invalid comment ID");
    }

    if (!content?.trim()) {
        throw new ApiError(400, "Comment content is required");
    }

    const comment = await Comments.findById(commentId);

    if (!comment) {
        throw new ApiError(404, "Comment not found");
    }

    if (comment.owner.toString() !== req.user._id.toString()) {
        throw new ApiError(403, "You are not authorized to edit this comment");
    }

    comment.content = content.trim();
    await comment.save();

    return res
        .status(200)
        .json(new apiResponse(200, comment, "Comment edited successfully"));
});

const deleteComment = asyncHandler(async (req, res) => {
    const { commentId } = req.params;

    if (!mongoose.isValidObjectId(commentId)) {
        throw new ApiError(400, "Invalid comment ID");
    }

    const comment = await Comments.findById(commentId);

    if (!comment) {
        throw new ApiError(404, "Comment not found");
    }

    if (comment.owner.toString() !== req.user._id.toString()) {
        throw new ApiError(403, "You are not authorized to delete this comment");
    }// why autharizing user here i make already verifyjwt middlware

    await Promise.all([
        Likes.deleteMany({ comment: comment._id }),
        Comments.findByIdAndDelete(commentId),
    ]);

    return res
        .status(200)
        .json(new apiResponse(200, {}, "Comment deleted successfully"));
});

export { getAllComment, addComment, deleteComment, editComment };
