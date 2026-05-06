import express from "express";

import { authenticateToken } from "../../middleware/authMiddleware.js";
import { getBranchDSAs, getBranchLeads } from "../../controllers/BranchController/branchController.js";
import { requiredBranch } from "../../middleware/roleMiddleware.js";

const router = express.Router();

router.get("/get-specific-branch/dsa", authenticateToken, requiredBranch, getBranchDSAs);
router.get("/get-branch-leads/leads", authenticateToken, requiredBranch, getBranchLeads);

export default router;