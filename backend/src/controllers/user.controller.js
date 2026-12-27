import asyncHandler from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import { User } from "../models/user.model.js";
import {
    uploadOnCloudinary,
    deleteFileFromCloudinary,
    deleteLocalFile,
} from "../utils/cloudinary.js";
import { apiResponse } from "../utils/apiResponse.js";
import { delCachePattern, getCache, setCache } from "../utils/cache.js";
import { purgeUserAndAccount } from "../utils/userCleanup.js";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

const isProd = process.env.NODE_ENV === "production";

const accessCookieOptions = {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    path: "/",
    maxAge: 24 * 60 * 60 * 1000, // 1 day
};

const refreshCookieOptions = {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    path: "/",
    maxAge: 10 * 24 * 60 * 60 * 1000, // 10 days
};

const clearCookieOptions = {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    path: "/",
};

const generateRefreshAndAccessToken = async (userId) => {
    try {
        const user = await User.findById(userId);
        const accessToken = user.genrateAccessToken();
        const refreshToken = user.genrateRefreshToken();

        user.refreshToken = refreshToken;
        await user.save({ validateBeforeSave: false });

        return { accessToken, refreshToken };
    } catch (error) {
        throw new ApiError(500, "Something went wrong while generating tokens");
    }
};

const registerUser = asyncHandler(async (req, res) => {
    const { fullname, email, userName, password } = req.body;

    const avatarLocalPath = req.files?.avatar?.[0]?.path;
    const coverImageLocalPath = req.files?.coverImage?.[0]?.path;

    if ([fullname, email, userName, password].some((field) => !field?.trim())) {
        deleteLocalFile(avatarLocalPath);
        deleteLocalFile(coverImageLocalPath);
        throw new ApiError(400, "fullname, email, userName and password are required");
    }

    if (!avatarLocalPath) {
        deleteLocalFile(coverImageLocalPath);
        throw new ApiError(400, "Avatar image is required for profile");
    }

    const existedUser = await User.findOne({
        $or: [{ email: email.toLowerCase() }, { userName: userName.toLowerCase() }],
    });

    if (existedUser) {
        deleteLocalFile(avatarLocalPath);
        deleteLocalFile(coverImageLocalPath);
        throw new ApiError(409, "User already exists with this email or username");
    }

    const avatar = await uploadOnCloudinary(avatarLocalPath, { isImage: true });
    const coverImage = coverImageLocalPath
        ? await uploadOnCloudinary(coverImageLocalPath, { isImage: true })
        : null;

    if (!avatar?.url) {
        throw new ApiError(500, "Failed to upload avatar to Cloudinary");
    }

    const user = await User.create({
        fullname: fullname.trim(),
        role: "user",
        avatar: avatar.url,
        avatarPublicId: avatar.public_id,
        coverImage: coverImage?.url || "",
        coverPublicId: coverImage?.public_id || "",
        email: email.toLowerCase().trim(),
        userName: userName.toLowerCase().trim(),
        password,
    });

    const createdUser = await User.findById(user._id).select("-password -refreshToken");

    if (!createdUser) {
        throw new ApiError(500, "Something went wrong while registering user");
    }

    const { accessToken, refreshToken } = await generateRefreshAndAccessToken(createdUser._id);

    return res
        .status(201)
        .cookie("accessToken", accessToken, accessCookieOptions)
        .cookie("refreshToken", refreshToken, refreshCookieOptions)
        .json(
            new apiResponse(
                201,
                { user: createdUser, accessToken, refreshToken },
                "User registered and logged in successfully"
            )
        );
});

const loginUser = asyncHandler(async (req, res) => {
    const { email, userName, password } = req.body;

    if (!(email || userName) || !password) {
        throw new ApiError(400, "Email or username and password are required");
    }

    const user = await User.findOne({
        $or: [
            email ? { email: email.toLowerCase().trim() } : null,
            userName ? { userName: userName.toLowerCase().trim() } : null,
        ].filter(Boolean),
    });

    if (!user) {
        throw new ApiError(404, "User does not exist");
    }

    if (user.isBlocked) {
        throw new ApiError(403, "Your account has been suspended by an administrator");
    }

    const isPassValid = await user.isPasswordCorrect(password);

    if (!isPassValid) {
        throw new ApiError(401, "Invalid user credentials");
    }

    const { accessToken, refreshToken } = await generateRefreshAndAccessToken(user._id);

    const loggedInUser = await User.findById(user._id).select("-password -refreshToken");

    return res
        .status(200)
        .cookie("accessToken", accessToken, accessCookieOptions)
        .cookie("refreshToken", refreshToken, refreshCookieOptions)
        .json(
            new apiResponse(
                200,
                { user: loggedInUser, accessToken, refreshToken },
                "User logged in successfully"
            )
        );
});

const logoutUser = asyncHandler(async (req, res) => {
    await User.findByIdAndUpdate(
        req.user._id,
        {
            $unset: {
                refreshToken: 1,
            },
        },
        { new: true }
    );

    return res
        .status(200)
        .clearCookie("accessToken", clearCookieOptions)
        .clearCookie("refreshToken", clearCookieOptions)
        .json(new apiResponse(200, {}, "User logged out successfully"));
});

const refreshAccessToken = asyncHandler(async (req, res) => {
    const incomingRefreshToken = req.cookies?.refreshToken || req.body?.refreshToken;

    if (!incomingRefreshToken) {
        throw new ApiError(401, "Unauthorized request");
    }

    let decodedToken;
    try {
        decodedToken = jwt.verify(
            incomingRefreshToken,
            process.env.REFRESH_TOKEN_SECRET
        );
    } catch (error) {
        throw new ApiError(401, "Invalid or expired refresh token");
    }

    const user = await User.findById(decodedToken?._id);

    if (!user || !user.refreshToken) {
        throw new ApiError(401, "Invalid refresh token");
    }

    if (incomingRefreshToken !== user.refreshToken) {
        throw new ApiError(401, "Refresh token is used or expired");
    }

    const { accessToken, refreshToken } = await generateRefreshAndAccessToken(user._id);

    return res
        .status(200)
        .cookie("accessToken", accessToken, accessCookieOptions)
        .cookie("refreshToken", refreshToken, refreshCookieOptions)
        .json(
            new apiResponse(
                200,
                { accessToken, refreshToken },
                "Access token refreshed successfully"
            )
        );
});

const changeCurrentUserPass = asyncHandler(async (req, res) => {
    const { oldPass, newPass, confPass } = req.body;

    if (!oldPass || !newPass || !confPass) {
        throw new ApiError(400, "All password fields are required");
    }

    if (newPass !== confPass) {
        throw new ApiError(400, "New password and confirm password do not match");
    }

    const user = await User.findById(req.user?._id);

    if (!user) {
        throw new ApiError(404, "User not found");
    }

    const isPassCorrect = await user.isPasswordCorrect(oldPass);

    if (!isPassCorrect) {
        throw new ApiError(401, "Incorrect current password");
    }

    user.password = newPass;
    await user.save({ validateBeforeSave: false });

    return res
        .status(200)
        .json(new apiResponse(200, {}, "Password changed successfully"));
});

const getCurrentUser = asyncHandler(async (req, res) => {
    return res
        .status(200)
        .json(new apiResponse(200, req.user, "Current user fetched successfully"));
});

const updateUserDetail = asyncHandler(async (req, res) => {
    const { fullname, email } = req.body;

    if (!fullname?.trim() || !email?.trim()) {
        throw new ApiError(400, "Fullname and email are required");
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existingWithEmail = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: req.user._id },
    });

    if (existingWithEmail) {
        throw new ApiError(409, "Email is already in use by another account");
    }

    const user = await User.findByIdAndUpdate(
        req.user._id,
        {
            $set: {
                fullname: fullname.trim(),
                email: normalizedEmail,
            },
        },
        { new: true }
    ).select("-password -refreshToken");

    return res
        .status(200)
        .json(new apiResponse(200, user, "Profile updated successfully"));
});

const updateAvatar = asyncHandler(async (req, res) => {
    const avatarLocalPath = req.file?.path;

    if (!avatarLocalPath) {
        throw new ApiError(400, "Avatar file is missing");
    }

    const user = await User.findById(req.user?._id).select("-password -refreshToken");

    if (!user) {
        deleteLocalFile(avatarLocalPath);
        throw new ApiError(404, "User not found");
    }

    const oldAvatarRef = user.avatarPublicId || user.avatar;
    const avatar = await uploadOnCloudinary(avatarLocalPath, { isImage: true });

    if (!avatar?.url || !avatar?.public_id) {
        throw new ApiError(500, "Error uploading avatar");
    }

    user.avatar = avatar.url;
    user.avatarPublicId = avatar.public_id;
    await user.save({ validateBeforeSave: false });

    if (oldAvatarRef) {
        await deleteFileFromCloudinary(oldAvatarRef, "image");
    }

    await delCachePattern("channel:");
    await delCachePattern("videos:");

    return res
        .status(200)
        .json(new apiResponse(200, user, "Avatar updated successfully"));
});

const updateCover = asyncHandler(async (req, res) => {
    const coverLocalPath = req.file?.path;

    if (!coverLocalPath) {
        throw new ApiError(400, "Cover file is missing");
    }

    const user = await User.findById(req.user?._id).select("-password -refreshToken");

    if (!user) {
        deleteLocalFile(coverLocalPath);
        throw new ApiError(404, "User not found");
    }

    const oldCoverRef = user.coverPublicId || user.coverImage;
    const cover = await uploadOnCloudinary(coverLocalPath, { isImage: true });

    if (!cover?.url || !cover?.public_id) {
        throw new ApiError(500, "Error uploading cover image");
    }

    user.coverImage = cover.url;
    user.coverPublicId = cover.public_id;
    await user.save({ validateBeforeSave: false });

    if (oldCoverRef) {
        await deleteFileFromCloudinary(oldCoverRef, "image");
    }

    await delCachePattern("channel:");

    return res
        .status(200)
        .json(new apiResponse(200, user, "Cover image updated successfully"));
});

const getUserChanelProfile = asyncHandler(async (req, res) => {
    const { userName } = req.params;

    if (!userName?.trim()) {
        throw new ApiError(400, "Username is missing");
    }

    const normalizedName = userName.toLowerCase().trim();
    const cacheKey = `channel:${normalizedName}:${req.user?._id || "guest"}`;
    const cached = await getCache(cacheKey);
    if (cached) {
        return res
            .status(200)
            .json(new apiResponse(200, cached, "Channel data fetched successfully"));
    }

    const channel = await User.aggregate([
        {
            $match: {
                userName: normalizedName,
            },
        },
        {
            $lookup: {
                from: "subscriptions",
                localField: "_id",
                foreignField: "channel",
                as: "subscribers",
            },
        },
        {
            $lookup: {
                from: "subscriptions",
                localField: "_id",
                foreignField: "subscriber",
                as: "subscribedTo",
            },
        },
        {
            $addFields: {
                subscriberCount: { $size: "$subscribers" },
                channelSubscribedToCount: { $size: "$subscribedTo" },
                isSubscribed: req.user?._id
                    ? {
                          $in: [
                              new mongoose.Types.ObjectId(req.user._id),
                              "$subscribers.subscriber",
                          ],
                      }
                    : false,
            },
        },
        {
            $project: {
                fullname: 1,
                userName: 1,
                avatar: 1,
                coverImage: 1,
                subscriberCount: 1,
                channelSubscribedToCount: 1,
                isSubscribed: 1,
                email: 1,
                createdAt: 1,
            },
        },
    ]);

    if (!channel?.length) {
        throw new ApiError(404, "Channel does not exist");
    }

    await setCache(cacheKey, channel[0], 60);

    return res
        .status(200)
        .json(new apiResponse(200, channel[0], "Channel data fetched successfully"));
});

const getWatchHistory = asyncHandler(async (req, res) => {
    const user = await User.aggregate([
        {
            $match: {
                _id: new mongoose.Types.ObjectId(req.user._id),
            },
        },
        {
            $lookup: {
                from: "videos",
                localField: "watchHistory",
                foreignField: "_id",
                as: "watchHistory",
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
                                        fullname: 1,
                                        userName: 1,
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
    ]);

    return res
        .status(200)
        .json(
            new apiResponse(
                200,
                user[0]?.watchHistory || [],
                "Watch history fetched successfully"
            )
        );
});

const deleteCurrentAccount = asyncHandler(async (req, res) => {
    const { password } = req.body;

    if (!password) {
        throw new ApiError(400, "Current password is required to delete your account");
    }

    const user = await User.findById(req.user._id);
    if (!user) {
        throw new ApiError(404, "User not found");
    }

    const isPassValid = await user.isPasswordCorrect(password);
    if (!isPassValid) {
        throw new ApiError(401, "Incorrect password");
    }

    await purgeUserAndAccount(user._id);

    return res
        .status(200)
        .clearCookie("accessToken", clearCookieOptions)
        .clearCookie("refreshToken", clearCookieOptions)
        .json(
            new apiResponse(
                200,
                {},
                "Account and all associated content deleted successfully"
            )
        );
});

export {
    registerUser,
    loginUser,
    logoutUser,
    refreshAccessToken,
    changeCurrentUserPass,
    getCurrentUser,
    updateUserDetail,
    updateAvatar,
    updateCover,
    getUserChanelProfile,
    getWatchHistory,
    deleteCurrentAccount,
};
