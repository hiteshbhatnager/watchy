import express from "express";
import {
    adminLogin,
    createUserByAdmin,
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
    getCloudinaryAudit,
    deleteCloudinaryResource,
    purgeUnlinkedCloudinary,
} from "../controllers/admin.controller.js";
import verifyJwt, { authorizeRoles } from "../middleware/auth.middleware.js";
import { upload } from "../middleware/multer.middleware.js";

const router = express.Router();

// Admin login only (no public admin creation)
router.route("/login").post(adminLogin);

// Protected admin control plane
router.use(verifyJwt, authorizeRoles("admin"));

router.route("/overview").get(getAdminOverview);

router
    .route("/users")
    .get(getAllUsersAdmin)
    .post(upload.single("avatar"), createUserByAdmin);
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

router
    .route("/cloudinary")
    .get(getCloudinaryAudit)
    .delete(deleteCloudinaryResource);
router.route("/cloudinary/purge-unlinked").post(purgeUnlinkedCloudinary);

export default router;
