import mongoose from "mongoose";
import asyncHandler from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import { apiResponse } from "../utils/apiResponse.js";
import { User } from "../models/user.model.js";
import { Video } from "../models/video.model.js";
import { Comments } from "../models/comments.model.js";
import { Tweets } from "../models/tweets.model.js";

const getAdminOverview = asyncHandler(async (req, res) => {
    const [totalUsers, totalVideos, totalComments, totalTweets, recentUsers] =
        await Promise.all([
            User.countDocuments(),
            Video.countDocuments(),
            Comments.countDocuments(),
            Tweets.countDocuments(),
            User.find()
                .select("userName fullname email role avatar createdAt")
                .sort({ createdAt: -1 })
                .limit(20),
        ]);

    return res.status(200).json(
        new apiResponse(
            200,
            {
                counts: { totalUsers, totalVideos, totalComments, totalTweets },
                recentUsers,
            },
            "Admin overview fetched successfully"
        )
    );
});

const updateUserRole = asyncHandler(async (req, res) => {
    const { userId } = req.params;
    const { role } = req.body;

    if (!mongoose.isValidObjectId(userId)) {
        throw new ApiError(400, "Invalid user ID");
    }

    if (!["user", "moderator", "admin"].includes(role)) {
        throw new ApiError(400, "Role must be user, moderator, or admin");
    }

    if (userId === req.user._id.toString() && role !== "admin") {
        throw new ApiError(400, "You cannot downgrade your own admin role");
    }

    const updatedUser = await User.findByIdAndUpdate(
        userId,
        { $set: { role } },
        { new: true }
    ).select("-password -refreshToken");

    if (!updatedUser) {
        throw new ApiError(404, "User not found");
    }

    return res
        .status(200)
        .json(new apiResponse(200, updatedUser, "User role updated successfully"));
});

export { getAdminOverview, updateUserRole };
