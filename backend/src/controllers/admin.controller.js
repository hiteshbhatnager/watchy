import mongoose from "mongoose";
import asyncHandler from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import { apiResponse } from "../utils/apiResponse.js";
import { User } from "../models/user.model.js";
import { Video } from "../models/video.model.js";
import { Comments } from "../models/comments.model.js";
import { Tweets } from "../models/tweets.model.js";
import { Playlist } from "../models/playlist.model.js";
import { Likes } from "../models/likes.model.js";
import { Subscription } from "../models/subscription.model.js";
import { deleteFileFromCloudinary } from "../utils/cloudinary.js";
import { delCachePattern } from "../utils/cache.js";
import { escapeRegex } from "../middleware/security.middleware.js";
import { purgeOrphanedRecords, purgeUserAndAccount } from "../utils/userCleanup.js";

const isProd = process.env.NODE_ENV === "production";

const accessCookieOptions = {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    path: "/",
    maxAge: 24 * 60 * 60 * 1000,
};

const refreshCookieOptions = {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    path: "/",
    maxAge: 10 * 24 * 60 * 60 * 1000,
};

const adminLogin = asyncHandler(async (req, res) => {
    const { email, userName, password } = req.body;

    if (!(email || userName) || !password) {
        throw new ApiError(400, "Admin email or username and password are required");
    }

    const user = await User.findOne({
        $or: [
            email ? { email: email.toLowerCase().trim() } : null,
            userName ? { userName: userName.toLowerCase().trim() } : null,
        ].filter(Boolean),
    });

    if (!user) {
        throw new ApiError(404, "Account not found");
    }

    if (user.isBlocked) {
        throw new ApiError(403, "This admin account is suspended");
    }

    const isPassValid = await user.isPasswordCorrect(password);
    if (!isPassValid) {
        throw new ApiError(401, "Invalid credentials");
    }

    if (user.role !== "admin") {
        throw new ApiError(403, "Access denied: Admin privileges required");
    }

    const accessToken = user.genrateAccessToken();
    const refreshToken = user.genrateRefreshToken();

    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });

    const loggedInAdmin = await User.findById(user._id).select(
        "-password -refreshToken"
    );

    return res
        .status(200)
        .cookie("accessToken", accessToken, accessCookieOptions)
        .cookie("refreshToken", refreshToken, refreshCookieOptions)
        .json(
            new apiResponse(
                200,
                { user: loggedInAdmin, accessToken, refreshToken },
                "Admin logged in successfully"
            )
        );
});

const getAdminOverview = asyncHandler(async (req, res) => {
    const [
        totalUsers,
        totalVideos,
        totalComments,
        totalTweets,
        totalPlaylists,
        blockedUsers,
    ] = await Promise.all([
        User.countDocuments(),
        Video.countDocuments(),
        Comments.countDocuments(),
        Tweets.countDocuments(),
        Playlist.countDocuments(),
        User.countDocuments({ isBlocked: true }),
    ]);

    return res.status(200).json(
        new apiResponse(
            200,
            {
                counts: {
                    totalUsers,
                    totalVideos,
                    totalComments,
                    totalTweets,
                    totalPlaylists,
                    blockedUsers,
                },
            },
            "Admin overview fetched successfully"
        )
    );
});

const getAllUsersAdmin = asyncHandler(async (req, res) => {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const q = req.query.q?.trim();

    const filter = q
        ? {
              $or: [
                  { userName: { $regex: escapeRegex(q), $options: "i" } },
                  { fullname: { $regex: escapeRegex(q), $options: "i" } },
                  { email: { $regex: escapeRegex(q), $options: "i" } },
              ],
          }
        : {};

    const [docs, totalDocs] = await Promise.all([
        User.find(filter)
            .select("userName fullname email role isBlocked avatar createdAt")
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit),
        User.countDocuments(filter),
    ]);

    const totalPages = Math.max(1, Math.ceil(totalDocs / limit));
    return res.status(200).json(
        new apiResponse(
            200,
            {
                docs,
                totalDocs,
                limit,
                page,
                totalPages,
                hasNextPage: page < totalPages,
                hasPrevPage: page > 1,
            },
            "Users fetched successfully"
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

const toggleBlockUser = asyncHandler(async (req, res) => {
    const { userId } = req.params;

    if (!mongoose.isValidObjectId(userId)) {
        throw new ApiError(400, "Invalid user ID");
    }

    if (userId === req.user._id.toString()) {
        throw new ApiError(400, "You cannot block your own admin account");
    }

    const user = await User.findById(userId).select("-password");
    if (!user) {
        throw new ApiError(404, "User not found");
    }

    user.isBlocked = !user.isBlocked;
    if (user.isBlocked) {
        user.refreshToken = undefined;
    }
    await user.save({ validateBeforeSave: false });

    return res
        .status(200)
        .json(
            new apiResponse(
                200,
                user,
                user.isBlocked ? "User blocked successfully" : "User unblocked successfully"
            )
        );
});

const deleteUserAdmin = asyncHandler(async (req, res) => {
    const { userId } = req.params;

    if (!mongoose.isValidObjectId(userId)) {
        throw new ApiError(400, "Invalid user ID");
    }

    if (userId === req.user._id.toString()) {
        throw new ApiError(400, "You cannot delete your own admin account");
    }

    const deleted = await purgeUserAndAccount(userId);
    if (!deleted) {
        throw new ApiError(404, "User not found");
    }

    return res
        .status(200)
        .json(new apiResponse(200, {}, "User and associated content deleted"));
});

const getAllVideosAdmin = asyncHandler(async (req, res) => {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const q = req.query.q?.trim();

    const filter = q
        ? {
              $or: [
                  { title: { $regex: escapeRegex(q), $options: "i" } },
                  { description: { $regex: escapeRegex(q), $options: "i" } },
              ],
          }
        : {};

    const [docs, totalDocs] = await Promise.all([
        Video.find(filter)
            .populate("owner", "userName fullname avatar email")
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit),
        Video.countDocuments(filter),
    ]);

    const totalPages = Math.max(1, Math.ceil(totalDocs / limit));
    return res.status(200).json(
        new apiResponse(
            200,
            {
                docs,
                totalDocs,
                limit,
                page,
                totalPages,
                hasNextPage: page < totalPages,
                hasPrevPage: page > 1,
            },
            "All videos fetched for admin"
        )
    );
});

const toggleVideoPublishAdmin = asyncHandler(async (req, res) => {
    const { videoId } = req.params;

    if (!mongoose.isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid video ID");
    }

    const video = await Video.findById(videoId).populate(
        "owner",
        "userName fullname avatar"
    );
    if (!video) {
        throw new ApiError(404, "Video not found");
    }

    video.isPublish = !video.isPublish;
    await video.save();
    await delCachePattern("videos:");

    return res
        .status(200)
        .json(new apiResponse(200, video, "Video visibility updated by admin"));
});

const deleteVideoAdmin = asyncHandler(async (req, res) => {
    const { videoId } = req.params;

    if (!mongoose.isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid video ID");
    }

    const video = await Video.findById(videoId);
    if (!video) {
        throw new ApiError(404, "Video not found");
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
        .json(new apiResponse(200, {}, "Video deleted by admin"));
});

const getAllTweetsAdmin = asyncHandler(async (req, res) => {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const q = req.query.q?.trim();

    const filter = q
        ? { content: { $regex: escapeRegex(q), $options: "i" } }
        : {};

    const [docs, totalDocs] = await Promise.all([
        Tweets.find(filter)
            .populate("owner", "userName fullname avatar email")
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit),
        Tweets.countDocuments(filter),
    ]);

    const totalPages = Math.max(1, Math.ceil(totalDocs / limit));
    return res.status(200).json(
        new apiResponse(
            200,
            {
                docs,
                totalDocs,
                limit,
                page,
                totalPages,
                hasNextPage: page < totalPages,
                hasPrevPage: page > 1,
            },
            "All tweets fetched for admin"
        )
    );
});

const deleteTweetAdmin = asyncHandler(async (req, res) => {
    const { tweetId } = req.params;

    if (!mongoose.isValidObjectId(tweetId)) {
        throw new ApiError(400, "Invalid tweet ID");
    }

    const tweet = await Tweets.findById(tweetId);
    if (!tweet) {
        throw new ApiError(404, "Tweet not found");
    }

    await Promise.all([
        Likes.deleteMany({ tweet: tweet._id }),
        Tweets.findByIdAndDelete(tweetId),
    ]);
    await delCachePattern("tweets:");

    return res
        .status(200)
        .json(new apiResponse(200, {}, "Tweet deleted by admin"));
});

const getAllCommentsAdmin = asyncHandler(async (req, res) => {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const q = req.query.q?.trim();

    const filter = q
        ? { content: { $regex: escapeRegex(q), $options: "i" } }
        : {};

    const [docs, totalDocs] = await Promise.all([
        Comments.find(filter)
            .populate("owner", "userName fullname avatar")
            .populate("video", "title")
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit),
        Comments.countDocuments(filter),
    ]);

    const totalPages = Math.max(1, Math.ceil(totalDocs / limit));
    return res.status(200).json(
        new apiResponse(
            200,
            {
                docs,
                totalDocs,
                limit,
                page,
                totalPages,
                hasNextPage: page < totalPages,
                hasPrevPage: page > 1,
            },
            "All comments fetched for admin"
        )
    );
});

const deleteCommentAdmin = asyncHandler(async (req, res) => {
    const { commentId } = req.params;

    if (!mongoose.isValidObjectId(commentId)) {
        throw new ApiError(400, "Invalid comment ID");
    }

    const comment = await Comments.findById(commentId);
    if (!comment) {
        throw new ApiError(404, "Comment not found");
    }

    await Promise.all([
        Likes.deleteMany({ comment: comment._id }),
        Comments.findByIdAndDelete(commentId),
    ]);

    return res
        .status(200)
        .json(new apiResponse(200, {}, "Comment deleted by admin"));
});

const getAllPlaylistsAdmin = asyncHandler(async (req, res) => {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));

    const [docs, totalDocs] = await Promise.all([
        Playlist.find()
            .populate("owner", "userName fullname avatar")
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit),
        Playlist.countDocuments(),
    ]);

    const totalPages = Math.max(1, Math.ceil(totalDocs / limit));
    return res.status(200).json(
        new apiResponse(
            200,
            {
                docs,
                totalDocs,
                limit,
                page,
                totalPages,
                hasNextPage: page < totalPages,
                hasPrevPage: page > 1,
            },
            "All playlists fetched for admin"
        )
    );
});

const deletePlaylistAdmin = asyncHandler(async (req, res) => {
    const { playlistId } = req.params;

    if (!mongoose.isValidObjectId(playlistId)) {
        throw new ApiError(400, "Invalid playlist ID");
    }

    const deleted = await Playlist.findByIdAndDelete(playlistId);
    if (!deleted) {
        throw new ApiError(404, "Playlist not found");
    }

    return res
        .status(200)
        .json(new apiResponse(200, {}, "Playlist deleted by admin"));
});

const cleanupOrphansAdmin = asyncHandler(async (req, res) => {
    const result = await purgeOrphanedRecords();
    return res
        .status(200)
        .json(
            new apiResponse(
                200,
                result,
                `Cleaned up ${result.deletedVideos} orphaned videos and related records`
            )
        );
});

export {
    adminLogin,
    getAdminOverview,
    getAllUsersAdmin,
    updateUserRole,
    toggleBlockUser,
    deleteUserAdmin,
    getAllVideosAdmin,
    toggleVideoPublishAdmin,
    deleteVideoAdmin,
    getAllTweetsAdmin,
    deleteTweetAdmin,
    getAllCommentsAdmin,
    deleteCommentAdmin,
    getAllPlaylistsAdmin,
    deletePlaylistAdmin,
    cleanupOrphansAdmin,
};
