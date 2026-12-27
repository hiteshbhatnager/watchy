import express from "express";
import {
    getAdminOverview,
    updateUserRole,
} from "../controllers/admin.controller.js";
import verifyJwt, { authorizeRoles } from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(verifyJwt, authorizeRoles("admin"));

router.route("/overview").get(getAdminOverview);
router.route("/users/:userId/role").patch(updateUserRole);

export default router;
