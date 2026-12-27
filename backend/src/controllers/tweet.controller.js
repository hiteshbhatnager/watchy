import mongoose from "mongoose";
import asyncHandler from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import { apiResponse } from "../utils/apiResponse.js";
import { Tweets } from "../models/tweets.model.js";
import { Likes } from "../models/likes.model.js";
import { delCachePattern, getCache, setCache } from "../utils/cache.js";

const buildTweetPipeline = (matchStage, currentUserId, skip = 0, limit = 15) => [
    { $match: matchStage },
    { $sort: { createdAt: -1 } },
    { $skip: skip },
    { $limit: limit },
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
            foreignField: "tweet",
            as: "likes",
        },
    },
    {
        $addFields: {
            owner: { $first: "$owner" },
            likesCount: { $size: "$likes" },
            isLiked: currentUserId
                ? {
                      $in: [
                          new mongoose.Types.ObjectId(currentUserId),
                          "$likes.likedBy",
                      ],
                  }
                : false,
        },
    },
    {
        $project: {
            likes: 0,
        },
    },
];

const createTweet = asyncHandler(async (req, res) => {
    const { content } = req.body;

    if (!content?.trim()) {
        throw new ApiError(400, "Tweet content is required");
    }

    const tweet = await Tweets.create({
        owner: req.user._id,
        content: content.trim(),
    });

    const createdTweet = await Tweets.findById(tweet._id).populate(
        "owner",
        "userName fullname avatar"
    );

    await delCachePattern("tweets:");

    return res
        .status(201)
        .json(new apiResponse(201, createdTweet, "Tweet created successfully"));
});

const getAllTweets = asyncHandler(async (req, res) => {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 15));
    const skip = (page - 1) * limit;

    const cacheKey = `tweets:all:${page}:${limit}:${req.user?._id || "guest"}`;
    const cached = await getCache(cacheKey);
    if (cached) {
        return res
            .status(200)
            .json(new apiResponse(200, cached, "Tweets fetched successfully"));
    }

    const [docs, totalDocs] = await Promise.all([
        Tweets.aggregate(buildTweetPipeline({}, req.user?._id, skip, limit)),
        Tweets.countDocuments(),
    ]);

    const totalPages = Math.max(1, Math.ceil(totalDocs / limit));
    const payload = {
        docs,
        totalDocs,
        limit,
        page,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
    };

    await setCache(cacheKey, payload, 30);

    return res
        .status(200)
        .json(new apiResponse(200, payload, "Tweets fetched successfully"));
});

const getUserTweets = asyncHandler(async (req, res) => {
    const { userId } = req.params;

    if (!mongoose.isValidObjectId(userId)) {
        throw new ApiError(400, "Invalid user ID");
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const tweets = await Tweets.aggregate(
        buildTweetPipeline(
            { owner: new mongoose.Types.ObjectId(userId) },
            req.user?._id,
            skip,
            limit
        )
    );

    return res
        .status(200)
        .json(new apiResponse(200, tweets, "User tweets fetched successfully"));
});

const updateTweet = asyncHandler(async (req, res) => {
    const { tweetId } = req.params;
    const { content } = req.body;

    if (!mongoose.isValidObjectId(tweetId)) {
        throw new ApiError(400, "Invalid tweet ID");
    }

    if (!content?.trim()) {
        throw new ApiError(400, "Tweet content is required");
    }

    const tweet = await Tweets.findById(tweetId);

    if (!tweet) {
        throw new ApiError(404, "Tweet not found");
    }

    if (tweet.owner.toString() !== req.user._id.toString()) {
        throw new ApiError(403, "You are not authorized to update this tweet");
    }

    tweet.content = content.trim();
    await tweet.save();
    await delCachePattern("tweets:");

    return res
        .status(200)
        .json(new apiResponse(200, tweet, "Tweet updated successfully"));
});

const deleteTweet = asyncHandler(async (req, res) => {
    const { tweetId } = req.params;

    if (!mongoose.isValidObjectId(tweetId)) {
        throw new ApiError(400, "Invalid tweet ID");
    }

    const tweet = await Tweets.findById(tweetId);

    if (!tweet) {
        throw new ApiError(404, "Tweet not found");
    }

    const isPrivileged = ["admin", "moderator"].includes(req.user.role);
    if (tweet.owner.toString() !== req.user._id.toString() && !isPrivileged) {
        throw new ApiError(403, "You are not authorized to delete this tweet");
    }

    await Promise.all([
        Likes.deleteMany({ tweet: tweet._id }),
        Tweets.findByIdAndDelete(tweetId),
    ]);

    await delCachePattern("tweets:");

    return res
        .status(200)
        .json(new apiResponse(200, {}, "Tweet deleted successfully"));
});

export { createTweet, getAllTweets, getUserTweets, updateTweet, deleteTweet };
