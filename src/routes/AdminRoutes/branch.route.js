import express from "express";

import { requireAdmin } from "../../middleware/roleMiddleware.js";
import { authenticateToken } from "../../middleware/authMiddleware.js";

import { getBranches, getBranchById, createBranch, updateBranch, deleteBranch } from "../../controllers/AdminController/branch.Controller.js";

const router = express.Router();

router.get("/branches", authenticateToken, requireAdmin, getBranches);
router.get("/branches/:id", authenticateToken, requireAdmin, getBranchById);
router.post("/branches", authenticateToken, requireAdmin, createBranch);
router.put("/branches/:id", authenticateToken, requireAdmin, updateBranch);
router.delete("/branches/:id", authenticateToken, requireAdmin, deleteBranch);

export default router;