import express from "express";
import {
    toggleSubscription,
    getUserChannelSubscribers,
    getSubscribedChannels,
} from "../controllers/subscription.controller.js";
import verifyJwt from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(verifyJwt);

router
    .route("/c/:channelId")
    .get(getUserChannelSubscribers)
    .post(toggleSubscription);
router.route("/u/:subscriberId").get(getSubscribedChannels);

export default router;
