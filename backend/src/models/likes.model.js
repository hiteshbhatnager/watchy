import mongoose, { Schema } from "mongoose";

const likesSchema = new Schema(
    {
        likedBy: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        video: {
            type: Schema.Types.ObjectId,
            ref: "Video",
        },
        comment: {
            type: Schema.Types.ObjectId,
            ref: "Comments",
        },
        tweet: {
            type: Schema.Types.ObjectId,
            ref: "Tweets",
        },
    },
    {
        timestamps: true,
    }
);

export const Likes = mongoose.model("Likes", likesSchema);
