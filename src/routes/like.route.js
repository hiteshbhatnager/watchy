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
router.route("/toggle-tweet like").get(toggleTweetLike);
router.route("/toggle-video-like").get(toggleVideoLike);
router.route("/get-video-like").get(getLikedVideos);

export default router