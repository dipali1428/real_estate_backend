import express from "express";
import { authenticateToken } from "../../middleware/authMiddleware.js";
import { requireUnlistedAdmin } from "../../middleware/roleMiddleware.js";

import unlistedAdminRoutes from "./admin.routes.js";
import unlistedUserRoutes from "./user.routes.js";
import adminAnalyticsRoutes from "./adminAnalytics.routes.js";
import publicroutes from "./publicroutes.js";

const router = express.Router();

/* ===========================
   AUTH ROUTES
=========================== */
router.use("/auth", unlistedUserRoutes);

/* ===========================
   USER ROUTES
=========================== */
router.use("/user", authenticateToken, unlistedUserRoutes);

/* ===========================
   ADMIN ROUTES
=========================== */
router.use(
  "/admin",
  authenticateToken,
  requireUnlistedAdmin,
  unlistedAdminRoutes
);

/* ===========================
   ADMIN ANALYTICS
=========================== */
router.use(
  "/admin/analytics",
  authenticateToken,
  requireUnlistedAdmin,
  adminAnalyticsRoutes
);

/* ===========================
   PUBLIC ROUTES
=========================== */
router.use("/public", publicroutes);   // ✅ THIS IS CORRECT

export default router;
