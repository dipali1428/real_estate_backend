import express from "express";

import { authenticateToken } from "../../middleware/authMiddleware.js";
import { requireAdmin, requireAdminAndDirector } from "../../middleware/roleMiddleware.js";

import { getDSAList, updateDSAUser, deleteDSAUser, getUnassignedDSAs, getAssignedDSAsWithRM, assignDSAToRM, getDSAKYCStatus, updateDSAKYCStatus, downloadDSAList } from "../../controllers/AdminController/adminController.js";

const router = express.Router();

// Get/Download DSA list, Update, Delete 
router.get("/dsalist", authenticateToken, requireAdminAndDirector, getDSAList);
router.get("/dsalist/download", authenticateToken, requireAdmin, downloadDSAList);
router.put("/dsalist/:id", authenticateToken, requireAdmin, updateDSAUser);
router.delete("/dsalist/:id", authenticateToken, requireAdmin, deleteDSAUser);

// Get DSA KYC Status
router.get("/get-dsa-kyc-status", authenticateToken, requireAdminAndDirector, getDSAKYCStatus);
router.put("/update-dsa-kyc-status/:user_id", authenticateToken, requireAdminAndDirector, updateDSAKYCStatus);

// Get Unassigned DSAs
router.get("/unassigned-dsas", authenticateToken, requireAdmin, getUnassignedDSAs);
router.get("/assigned-dsas", authenticateToken, requireAdmin, getAssignedDSAsWithRM);

// Assign DSA to RM
router.put("/assign-dsa-to-rm", authenticateToken, requireAdmin, assignDSAToRM);

export default router;