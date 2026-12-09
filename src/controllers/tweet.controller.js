import asyncHandler from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import Tweet from "../models/tweets.model.js"

const uploadTweet = asyncHandler(async (req, res) => {
    const { content } = req.body
    const userId = req.user._id

    const tweet = await Tweet.create({
        owner: userId,
        content: content,
    })

    if (!tweet) {
        throw new ApiError(400, "Failed to upload tweet")
    }

    res.status(201).json({
        success: true,
        message: "Tweet uploaded successfully",
        data: tweet
    })
})

const updateTweet = asyncHandler(async (req, res) => {
    const { tweetId } = req.params
    const { content } = req.body

    const tweet = await Tweet.findByIdAndUpdate(
        tweetId,
        { content },
        { new: true }
    )

    if (!tweet) {
        throw new ApiError(404, "Tweet not found")
    }

    res.status(200).json({
        success: true,
        message: "Tweet updated successfully",
        data: tweet
    })
})

const deleteTweet = asyncHandler(async (req, res) => {
    const { tweetId } = req.params

    const tweet = await Tweet.findByIdAndDelete(tweetId)

    if (!tweet) {
        throw new ApiError(404, "Tweet not found")
    }

    res.status(200).json({
        success: true,
        message: "Tweet deleted successfully"
    })
})

export {
    uploadTweet,
    updateTweet,
    deleteTweet
}