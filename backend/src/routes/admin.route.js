import express from "express";
import {
    adminLogin,
    getAdminOverview,
    getAllUsersAdmin,
    updateUserRole,
    toggleBlockUser,
    deleteUserAdmin,
    getAllVideosAdmin,
    toggleVideoPublishAdmin,
    deleteVideoAdmin,
    getAllTweetsAdmin,
    deleteTweetAdmin,
    getAllCommentsAdmin,
    deleteCommentAdmin,
    getAllPlaylistsAdmin,
    deletePlaylistAdmin,
    cleanupOrphansAdmin,
} from "../controllers/admin.controller.js";
import verifyJwt, { authorizeRoles } from "../middleware/auth.middleware.js";

const router = express.Router();

// Public admin login (validates password + role === "admin")
router.route("/login").post(adminLogin);

// Protected admin control plane
router.use(verifyJwt, authorizeRoles("admin"));

router.route("/overview").get(getAdminOverview);

router.route("/users").get(getAllUsersAdmin);
router.route("/users/:userId/role").patch(updateUserRole);
router.route("/users/:userId/block").patch(toggleBlockUser);
router.route("/users/:userId").delete(deleteUserAdmin);

router.route("/videos").get(getAllVideosAdmin);
router.route("/videos/:videoId/publish").patch(toggleVideoPublishAdmin);
router.route("/videos/:videoId").delete(deleteVideoAdmin);

router.route("/tweets").get(getAllTweetsAdmin);
router.route("/tweets/:tweetId").delete(deleteTweetAdmin);

router.route("/comments").get(getAllCommentsAdmin);
router.route("/comments/:commentId").delete(deleteCommentAdmin);

router.route("/playlists").get(getAllPlaylistsAdmin);
router.route("/playlists/:playlistId").delete(deletePlaylistAdmin);

router.route("/cleanup-orphans").post(cleanupOrphansAdmin);

export default router;
