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
import {
    deleteFileFromCloudinary,
    deleteFilesFromCloudinary,
    deleteLocalFile,
    extractCloudinaryPublicId,
    listCloudinaryResources,
    uploadOnCloudinary,
} from "../utils/cloudinary.js";
import { delCachePattern } from "../utils/cache.js";
import { escapeRegex } from "../middleware/security.middleware.js";
import { purgeOrphanedRecords, purgeUserAndAccount } from "../utils/userCleanup.js";

const buildDefaultAvatar = (label = "A") => {
    const initial = encodeURIComponent((label.trim()[0] || "A").toUpperCase());
    return `data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='32' fill='%23e11d48'/><text x='50%' y='54%' dominant-baseline='middle' text-anchor='middle' fill='white' font-family='sans-serif' font-size='28' font-weight='bold'>${initial}</text></svg>`;
};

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

const createUserByAdmin = asyncHandler(async (req, res) => {
    const { fullname, userName, email, password, role = "admin" } = req.body;
    const avatarLocalPath = req.file?.path;

    if ([fullname, userName, email, password].some((f) => !f?.trim())) {
        deleteLocalFile(avatarLocalPath);
        throw new ApiError(400, "fullname, userName, email and password are required");
    }

    if (!["user", "moderator", "admin"].includes(role)) {
        deleteLocalFile(avatarLocalPath);
        throw new ApiError(400, "Role must be user, moderator, or admin");
    }

    const normalizedEmail = email.toLowerCase().trim();
    const normalizedUser = userName.toLowerCase().trim();
    const duplicate = await User.exists({
        $or: [{ email: normalizedEmail }, { userName: normalizedUser }],
    });
    if (duplicate) {
        deleteLocalFile(avatarLocalPath);
        throw new ApiError(409, "User already exists with this email or username");
    }

    let avatarUrl = buildDefaultAvatar(fullname);
    let avatarPublicId = "";
    if (avatarLocalPath) {
        const uploaded = await uploadOnCloudinary(avatarLocalPath, { isImage: true });
        if (uploaded?.url) {
            avatarUrl = uploaded.url;
            avatarPublicId = uploaded.public_id || "";
        }
    }

    const created = await User.create({
        fullname: fullname.trim(),
        userName: normalizedUser,
        email: normalizedEmail,
        password,
        role,
        avatar: avatarUrl,
        avatarPublicId,
    });

    const sanitized = await User.findById(created._id).select("-password -refreshToken");

    return res
        .status(201)
        .json(new apiResponse(201, sanitized, `Created ${role} account successfully`));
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

async function buildCloudinaryAuditData() {
    const [cloudVideos, cloudImages, dbVideos, dbUsers] = await Promise.all([
        listCloudinaryResources("video"),
        listCloudinaryResources("image"),
        Video.find()
            .select("_id title videoFile videoPublicId thumbnail thumbnailPublicId owner")
            .populate("owner", "userName fullname email"),
        User.find().select("_id userName fullname avatar avatarPublicId coverImage coverPublicId"),
    ]);

    const linkedMap = new Map();

    for (const v of dbVideos) {
        const videoPid = v.videoPublicId || extractCloudinaryPublicId(v.videoFile);
        const thumbPid = v.thumbnailPublicId || extractCloudinaryPublicId(v.thumbnail);
        const ownerInfo = v.owner
            ? {
                  _id: v.owner._id,
                  userName: v.owner.userName,
                  fullname: v.owner.fullname,
              }
            : null;

        if (videoPid) {
            linkedMap.set(`video:${videoPid}`, {
                kind: "video",
                videoId: v._id,
                videoTitle: v.title,
                owner: ownerInfo,
            });
        }
        if (thumbPid) {
            linkedMap.set(`image:${thumbPid}`, {
                kind: "thumbnail",
                videoId: v._id,
                videoTitle: v.title,
                owner: ownerInfo,
            });
        }
    }

    for (const u of dbUsers) {
        const avatarPid = u.avatarPublicId || extractCloudinaryPublicId(u.avatar);
        const coverPid = u.coverPublicId || extractCloudinaryPublicId(u.coverImage);
        const ownerInfo = {
            _id: u._id,
            userName: u.userName,
            fullname: u.fullname,
        };

        if (avatarPid) {
            linkedMap.set(`image:${avatarPid}`, {
                kind: "avatar",
                owner: ownerInfo,
            });
        }
        if (coverPid) {
            linkedMap.set(`image:${coverPid}`, {
                kind: "cover",
                owner: ownerInfo,
            });
        }
    }

    const normalize = (resource, resourceType) => {
        const linkedTo = linkedMap.get(`${resourceType}:${resource.public_id}`) || null;
        return {
            public_id: resource.public_id,
            resource_type: resourceType,
            format: resource.format,
            bytes: resource.bytes || 0,
            secure_url: resource.secure_url,
            created_at: resource.created_at,
            linked: Boolean(linkedTo),
            linkedTo,
        };
    };

    const resources = [
        ...cloudVideos.map((r) => normalize(r, "video")),
        ...cloudImages.map((r) => normalize(r, "image")),
    ].sort((a, b) => Number(a.linked) - Number(b.linked));

    const unlinked = resources.filter((r) => !r.linked);
    const unlinkedBytes = unlinked.reduce((acc, r) => acc + r.bytes, 0);

    return {
        summary: {
            total: resources.length,
            linked: resources.length - unlinked.length,
            unlinked: unlinked.length,
            unlinkedBytes,
        },
        resources,
    };
}

const getCloudinaryAudit = asyncHandler(async (req, res) => {
    const data = await buildCloudinaryAuditData();
    return res
        .status(200)
        .json(new apiResponse(200, data, "Cloudinary media audit fetched"));
});

const deleteCloudinaryResource = asyncHandler(async (req, res) => {
    const publicId = req.query.publicId || req.body?.publicId;
    const resourceType = req.query.resourceType || req.body?.resourceType || "image";

    if (!publicId) {
        throw new ApiError(400, "publicId is required");
    }

    if (!["image", "video"].includes(resourceType)) {
        throw new ApiError(400, "resourceType must be image or video");
    }

    await deleteFileFromCloudinary(publicId, resourceType);

    return res
        .status(200)
        .json(new apiResponse(200, {}, `Deleted ${publicId} from Cloudinary`));
});

const purgeUnlinkedCloudinary = asyncHandler(async (req, res) => {
    const { resources } = await buildCloudinaryAuditData();
    const unlinkedVideos = resources
        .filter((r) => !r.linked && r.resource_type === "video")
        .map((r) => r.public_id);
    const unlinkedImages = resources
        .filter((r) => !r.linked && r.resource_type === "image")
        .map((r) => r.public_id);

    await Promise.all([
        deleteFilesFromCloudinary(unlinkedVideos, "video"),
        deleteFilesFromCloudinary(unlinkedImages, "image"),
    ]);

    const totalRemoved = unlinkedVideos.length + unlinkedImages.length;

    return res
        .status(200)
        .json(
            new apiResponse(
                200,
                { removedVideos: unlinkedVideos.length, removedImages: unlinkedImages.length },
                `Removed ${totalRemoved} unlinked files from Cloudinary`
            )
        );
});

export {
    adminLogin,
    createUserByAdmin,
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
    getCloudinaryAudit,
    deleteCloudinaryResource,
    purgeUnlinkedCloudinary,
};
