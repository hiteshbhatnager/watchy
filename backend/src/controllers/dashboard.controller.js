import mongoose from "mongoose";
import asyncHandler from "../utils/asyncHandler.js";
import { apiResponse } from "../utils/apiResponse.js";
import { Video } from "../models/video.model.js";
import { Subscription } from "../models/subscription.model.js";
import { Likes } from "../models/likes.model.js";

const getChannelStats = asyncHandler(async (req, res) => {
    const userId = new mongoose.Types.ObjectId(req.user._id);

    const [videoStats, totalSubscribers] = await Promise.all([
        Video.aggregate([
            { $match: { owner: userId } },
            {
                $group: {
                    _id: null,
                    totalVideos: { $sum: 1 },
                    totalViews: { $sum: "$views" },
                    videoIds: { $push: "$_id" },
                },
            },
        ]),
        Subscription.countDocuments({ channel: userId }),
    ]);

    const stats = videoStats[0] || { totalVideos: 0, totalViews: 0, videoIds: [] };
    const totalLikes = stats.videoIds.length
        ? await Likes.countDocuments({ video: { $in: stats.videoIds } })
        : 0;

    return res.status(200).json(
        new apiResponse(
            200,
            {
                totalVideos: stats.totalVideos,
                totalViews: stats.totalViews,
                totalSubscribers,
                totalLikes,
            },
            "Channel stats fetched successfully"
        )
    );
});

const getChannelVideos = asyncHandler(async (req, res) => {
    const videos = await Video.find({ owner: req.user._id }).sort({ createdAt: -1 });

    return res
        .status(200)
        .json(new apiResponse(200, videos, "Channel videos fetched successfully"));
});

export { getChannelStats, getChannelVideos };
