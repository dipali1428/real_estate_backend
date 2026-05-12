import express from "express";

import profileRoutes from "./profile.routes.js";
import dsaRoutes from "./dsa.routes.js";
import leadsRoutes from "./leads.routes.js";

const router = express.Router();

// Profile Route
router.use("/", profileRoutes);

// DSA Route
router.use("/", dsaRoutes);

// Accounts Lead Routes
router.use("/", leadsRoutes);

export default router;