import express from "express";
import { authenticateToken } from "../../middleware/authMiddleware.js";
import { requireUnlistedAdmin } from "../../middleware/roleMiddleware.js";

import unlistedAdminRoutes from "./admin.routes.js";
import unlistedUserRoutes from "./user.routes.js";
import adminAnalyticsRoutes from "./adminAnalytics.routes.js";
import publicroutes from "./publicroutes.js";
import { createEnquiry } from "../controllers/adminController/enquiryController.js";

const router = express.Router();

/* ===========================
   AUTH ROUTES (NO TOKEN HERE)
=========================== */
router.use("/auth", unlistedUserRoutes); // or auth.routes.js if separate

/* ===========================
   USER ROUTES
=========================== */
router.use(
  "/user",
  authenticateToken,   // 👈 user must be logged in
  unlistedUserRoutes
);

/* ===========================
   ADMIN ROUTES
=========================== */
router.use(
  "/admin",
  authenticateToken,   // 👈 FIRST
  requireUnlistedAdmin,// 👈 SECOND
  unlistedAdminRoutes
);

/* ===========================
   ADMIN ANALYTICS
=========================== */
router.use(
  "/admin/analytics",
  authenticateToken,   // 👈 FIRST
  requireUnlistedAdmin,// 👈 SECOND
  adminAnalyticsRoutes
);

router.use("/shares", publicroutes);
router.post('/enquiries', publicroutes);
router.get("/graph", publicroutes);
export default router;

