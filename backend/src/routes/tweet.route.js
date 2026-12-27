import express from "express";
import {
    createTweet,
    getAllTweets,
    getUserTweets,
    updateTweet,
    deleteTweet,
} from "../controllers/tweet.controller.js";
import verifyJwt, { optionalVerifyJwt } from "../middleware/auth.middleware.js";

const router = express.Router();

router.route("/").get(optionalVerifyJwt, getAllTweets);
router.route("/user/:userId").get(optionalVerifyJwt, getUserTweets);

router.use(verifyJwt);

router.route("/").post(createTweet);
router.route("/:tweetId").patch(updateTweet).delete(deleteTweet);

export default router;
