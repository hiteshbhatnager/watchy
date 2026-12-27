import { User } from "../models/user.model.js";
import { Video } from "../models/video.model.js";
import { Comments } from "../models/comments.model.js";
import { Tweets } from "../models/tweets.model.js";
import { Playlist } from "../models/playlist.model.js";
import { Likes } from "../models/likes.model.js";
import { Subscription } from "../models/subscription.model.js";
import { deleteFileFromCloudinary } from "./cloudinary.js";
import { delCachePattern } from "./cache.js";

export async function purgeUserContent(userId, userDoc = null) {
    const user = userDoc || (await User.findById(userId));

    const [userVideos, userComments, userTweets] = await Promise.all([
        Video.find({ owner: userId }).select(
            "_id videoFile videoPublicId thumbnail thumbnailPublicId"
        ),
        Comments.find({ owner: userId }).select("_id"),
        Tweets.find({ owner: userId }).select("_id"),
    ]);

    const videoIds = userVideos.map((v) => v._id);
    const commentIds = userComments.map((c) => c._id);
    const tweetIds = userTweets.map((t) => t._id);

    const cloudinaryDeletions = [
        ...userVideos.flatMap((v) => [
            deleteFileFromCloudinary(v.videoPublicId || v.videoFile, "video"),
            deleteFileFromCloudinary(v.thumbnailPublicId || v.thumbnail, "image"),
        ]),
    ];

    if (user) {
        cloudinaryDeletions.push(
            deleteFileFromCloudinary(user.avatarPublicId || user.avatar, "image"),
            deleteFileFromCloudinary(user.coverPublicId || user.coverImage, "image")
        );
    }

    await Promise.all([
        ...cloudinaryDeletions,
        Video.deleteMany({ owner: userId }),
        Comments.deleteMany({
            $or: [{ owner: userId }, { video: { $in: videoIds } }],
        }),
        Tweets.deleteMany({ owner: userId }),
        Playlist.deleteMany({ owner: userId }),
        videoIds.length
            ? Playlist.updateMany(
                  { videos: { $in: videoIds } },
                  { $pull: { videos: { $in: videoIds } } }
              )
            : Promise.resolve(),
        videoIds.length
            ? User.updateMany(
                  { watchHistory: { $in: videoIds } },
                  { $pull: { watchHistory: { $in: videoIds } } }
              )
            : Promise.resolve(),
        Likes.deleteMany({
            $or: [
                { likedBy: userId },
                { video: { $in: videoIds } },
                { comment: { $in: commentIds } },
                { tweet: { $in: tweetIds } },
            ],
        }),
        Subscription.deleteMany({
            $or: [{ subscriber: userId }, { channel: userId }],
        }),
    ]);

    await Promise.all([
        delCachePattern("videos:"),
        delCachePattern("channel:"),
        delCachePattern("tweets:"),
    ]);
}

export async function purgeUserAndAccount(userId) {
    const user = await User.findById(userId);
    if (!user) return null;
    await purgeUserContent(user._id, user);
    await User.deleteOne({ _id: user._id });
    return user;
}

export async function purgeOrphanedRecords() {
    const existingUsers = await User.find().select("_id");
    const validUserIds = existingUsers.map((u) => u._id);

    const orphanVideos = await Video.find({
        $or: [{ owner: { $nin: validUserIds } }, { owner: null }, { owner: { $exists: false } }],
    }).select("_id videoFile videoPublicId thumbnail thumbnailPublicId");

    const orphanVideoIds = orphanVideos.map((v) => v._id);

    await Promise.all([
        ...orphanVideos.flatMap((v) => [
            deleteFileFromCloudinary(v.videoPublicId || v.videoFile, "video"),
            deleteFileFromCloudinary(v.thumbnailPublicId || v.thumbnail, "image"),
        ]),
        orphanVideoIds.length
            ? Video.deleteMany({ _id: { $in: orphanVideoIds } })
            : Promise.resolve(),
        Comments.deleteMany({
            $or: [
                { owner: { $nin: validUserIds } },
                ...(orphanVideoIds.length ? [{ video: { $in: orphanVideoIds } }] : []),
            ],
        }),
        Tweets.deleteMany({ owner: { $nin: validUserIds } }),
        Playlist.deleteMany({ owner: { $nin: validUserIds } }),
        Likes.deleteMany({
            $or: [
                { likedBy: { $nin: validUserIds } },
                ...(orphanVideoIds.length ? [{ video: { $in: orphanVideoIds } }] : []),
            ],
        }),
        Subscription.deleteMany({
            $or: [
                { subscriber: { $nin: validUserIds } },
                { channel: { $nin: validUserIds } },
            ],
        }),
    ]);

    await Promise.all([
        delCachePattern("videos:"),
        delCachePattern("channel:"),
        delCachePattern("tweets:"),
    ]);

    return { deletedVideos: orphanVideoIds.length };
}
