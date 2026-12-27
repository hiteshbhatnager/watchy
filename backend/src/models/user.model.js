import mongoose, { Schema } from "mongoose";
import argon2 from "argon2";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

const userSchema = new Schema(
    {
        userName: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            index: true,
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },
        fullname: {
            type: String,
            required: true,
            trim: true,
            index: true,
        },
        role: {
            type: String,
            enum: ["user", "moderator", "admin"],
            default: "user",
        },
        isBlocked: {
            type: Boolean,
            default: false,
        },
        avatar: {
            type: String,
            required: true,
        },
        avatarPublicId: {
            type: String,
        },
        coverImage: {
            type: String,
        },
        coverPublicId: {
            type: String,
        },
        watchHistory: [
            {
                type: Schema.Types.ObjectId,
                ref: "Video",
            },
        ],
        password: {
            type: String,
            required: [true, "Password is required"],
        },
        refreshToken: {
            type: String,
        },
    },
    {
        timestamps: true,
    }
);

userSchema.pre("save", async function () {
    if (!this.isModified("password")) return;
    this.password = await argon2.hash(this.password, {
        type: argon2.argon2id,
        memoryCost: 19456,
        timeCost: 2,
        parallelism: 1,
    });
});

userSchema.pre("findOneAndDelete", async function () {
    const doc = await this.model.findOne(this.getFilter()).select("_id avatar avatarPublicId coverImage coverPublicId");
    if (doc) {
        const { purgeUserContent } = await import("../utils/userCleanup.js");
        await purgeUserContent(doc._id, doc);
    }
});

userSchema.methods.isPasswordCorrect = async function (password) {
    if (!this.password || !password) return false;
    if (this.password.startsWith("$argon2")) {
        return await argon2.verify(this.password, password);
    }
    return await bcrypt.compare(password, this.password);
};

userSchema.methods.genrateAccessToken = function () {
    return jwt.sign(
        {
            _id: this._id,
            email: this.email,
            userName: this.userName,
            fullname: this.fullname,
            role: this.role,
        },
        process.env.ACCESS_TOKEN_SECRET,
        {
            expiresIn: process.env.ACCESS_TOKEN_EXPIRY,
        }
    );
};

userSchema.methods.genrateRefreshToken = function () {
    return jwt.sign(
        {
            _id: this._id,
        },
        process.env.REFRESH_TOKEN_SECRET,
        {
            expiresIn: process.env.REFRESH_TOKEN_EXPIRY,
        }
    );
};

export const User = mongoose.model("User", userSchema);
