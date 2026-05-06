import express from "express";

import { authenticateToken } from "../../middleware/authMiddleware.js";
import { getBranchHeadDashboard } from "../../controllers/BranchHeadController/branchHeadController.js";

const router = express.Router();

router.get("/branch-head/detail-data", authenticateToken, getBranchHeadDashboard);

export default router;