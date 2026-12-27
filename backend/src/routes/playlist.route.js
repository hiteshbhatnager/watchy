import express from "express";
import {
    createPlaylist,
    getUserPlaylists,
    getPlaylistById,
    addVideoToPlaylist,
    removeVideoFromPlaylist,
    deletePlaylist,
    updatePlaylist,
} from "../controllers/playlist.controller.js";
import verifyJwt, { optionalVerifyJwt } from "../middleware/auth.middleware.js";

const router = express.Router();

router.route("/user/:userId").get(optionalVerifyJwt, getUserPlaylists);
router.route("/:playlistId").get(optionalVerifyJwt, getPlaylistById);

router.use(verifyJwt);

router.route("/").post(createPlaylist);
router.route("/:playlistId").patch(updatePlaylist).delete(deletePlaylist);
router.route("/add/:videoId/:playlistId").patch(addVideoToPlaylist);
router.route("/remove/:videoId/:playlistId").patch(removeVideoFromPlaylist);

export default router;
