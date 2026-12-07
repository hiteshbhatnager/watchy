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
})

const deleteTweet = asyncHandler(async (req, res) => {
    const {tweetId} = req.params

    const tweet = await Tweet.findbyidanddelete({tweetId})
})

export { uploadTweet }