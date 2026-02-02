import express from "express";
import unlistedAuthRoutes from "./unlistedAuth.routes.js";
import unlistedAdminRoutes from "./admin.routes.js"; // 👈 ADD THIS

const router = express.Router();

// existing auth routes
router.use("/auth", unlistedAuthRoutes);

// 👇 ADD ADMIN ROUTES
router.use("/admin", unlistedAdminRoutes);

export default router;
