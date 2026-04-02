import express from "express";

import leadRoutes from "./leads.routes.js";
import profileRoutes from "./profile.routes.js";
import miscRoutes from "./misc.routes.js";

const router = express.Router();

// Lead Routes
router.use("/", leadRoutes);

// Profile Routes
router.use("/", profileRoutes);

// Misc Routes
router.use("/", miscRoutes);

export default router;
