import express from "express"
import {
    toggleCommentLike,
    toggleTweetLike,
    toggleVideoLike,
    getLikedVideos
} from "../controllers/like.controller.js"
import verifyJwt from "../middleware/auth.middleware.js";

const router = express.Router();
router.use(verifyJwt)

router.route("/toggle-comment-like").get(toggleCommentLike);
router.route("/toggle-tweet like")