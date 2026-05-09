import express from "express";

import { requireAdmin } from "../../middleware/roleMiddleware.js";
import { authenticateToken } from "../../middleware/authMiddleware.js";

import { getBranches, getBranchById, createBranch, updateBranch, deleteBranch, getUnassignedDSAs, getAssignedDSAs, getDSAsByBranch, getAllBranches, assignDSAsToBranch, changeDSABranch, assignBranchToBranchUser, getBranchRoleUsers, changeBranchForBranchUser } from "../../controllers/AdminController/branch.Controller.js";

const router = express.Router();

// Create Branch Routes
router.get("/branches", authenticateToken, requireAdmin, getBranches);
router.post("/branches", authenticateToken, requireAdmin, createBranch);
router.get("/branches/:id", authenticateToken, requireAdmin, getBranchById);
router.put("/branches/:id", authenticateToken, requireAdmin, updateBranch);
router.delete("/branches/:id", authenticateToken, requireAdmin, deleteBranch);

// Branch Role User Management Routes
router.post("/branch/assign-branch-user", authenticateToken, requireAdmin, assignBranchToBranchUser);
router.get("/branch/branch-users", authenticateToken, requireAdmin, getBranchRoleUsers);
router.put("/branch/change-branch-user", authenticateToken, requireAdmin, changeBranchForBranchUser);

// DSA Assignment to Branch , Branch data
router.get("/branch/unassigned-dsas", authenticateToken, requireAdmin, getUnassignedDSAs);
router.get("/branch/assigned-dsas", authenticateToken, requireAdmin, getAssignedDSAs);
router.put("/branch/assign-dsas", authenticateToken, requireAdmin, assignDSAsToBranch);
router.get("/branch/:branch_id/dsas", authenticateToken, requireAdmin, getDSAsByBranch);
router.get("/branch/get-all-branches", authenticateToken, requireAdmin, getAllBranches);
router.put("/branch/change-dsa-branch", authenticateToken, requireAdmin, changeDSABranch);

export default router;