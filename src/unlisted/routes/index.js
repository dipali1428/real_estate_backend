import express from "express";

import unlistedAuthRoutes from "./unlistedAuth.routes.js";
import unlistedAdminRoutes from "./admin.routes.js";
import unlistedUserRoutes from "./user.routes.js";
import adminAnalyticsRoutes from "./adminAnalytics.routes.js";


const router = express.Router();

/* ===========================
   AUTH ROUTES
=========================== */
router.use("/auth", unlistedAuthRoutes);

/* ===========================
   ADMIN ROUTES
=========================== */
router.use("/admin", unlistedAdminRoutes);

/* ===========================
   USER ROUTES  ✅ (THIS FIXES 404)
=========================== */
router.use("/user", unlistedUserRoutes);
router.use("/admin/analytics", adminAnalyticsRoutes);



export default router;
