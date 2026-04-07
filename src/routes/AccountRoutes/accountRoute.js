import express from "express";

import profileRoutes from "./profile.routes.js";
import dsaRoutes from "./dsa.routes.js";

const router = express.Router();

// Profile Route
router.use("/", profileRoutes);

// DSA Route
router.use("/", dsaRoutes);

export default router;