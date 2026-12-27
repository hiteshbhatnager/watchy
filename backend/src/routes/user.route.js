import express from "express";
import {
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
} from "../controllers/user.controller.js";

import verifyJwt, { optionalVerifyJwt } from "../middleware/auth.middleware.js";
import { upload } from "../middleware/multer.middleware.js";

const router = express.Router();

router.route("/register").post(
    upload.fields([
        { name: "avatar", maxCount: 1 },
        { name: "coverImage", maxCount: 1 },
    ]),
    registerUser
);

router.route("/login").post(loginUser);
router.route("/refresh-token").post(refreshAccessToken);
router.route("/c/:userName").get(optionalVerifyJwt, getUserChanelProfile);

// Secured routes
router.route("/logout").post(verifyJwt, logoutUser);
router.route("/change-password").post(verifyJwt, changeCurrentUserPass);
router.route("/get-current-user").get(verifyJwt, getCurrentUser);
router.route("/update-profile").patch(verifyJwt, updateUserDetail);
router.route("/update-avatar").patch(verifyJwt, upload.single("avatar"), updateAvatar);
router.route("/update-cover").patch(verifyJwt, upload.single("coverImage"), updateCover);
router.route("/watch-history").get(verifyJwt, getWatchHistory);
router.route("/delete-account").delete(verifyJwt, deleteCurrentAccount);

export default router;
