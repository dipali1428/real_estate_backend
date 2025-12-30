import express from "express";
import { authenticateToken } from "../../middleware/authMiddleware.js";
import { requireAdmin } from "../../middleware/roleMiddleware.js";

import {
  getDSAList,
  getALLData,
  getRoleList,
  searchDSA,
  getContactUs,
  getAdminProfile,
  updateAdminProfile,
  getAllTickets,
  solveTicket,
  updateDSAUser,
  updateRoleUser,
  deleteDSAUser,
  updateContactStatus,
  getUnassignedDSAs,
  getRMList,
  assignDSAToRM,
  addRoleUser,
} from "../../controllers/AdminController/adminController.js";

const router = express.Router();

router.get("/adminProfile", authenticateToken, requireAdmin, getAdminProfile);
router.put(
  "/adminProfile/update",
  authenticateToken,
  requireAdmin,
  updateAdminProfile
);

router.get("/dsalist", authenticateToken, requireAdmin, getDSAList);
router.get("/getalldata", authenticateToken, requireAdmin, getALLData);
router.get("/rolelist", authenticateToken, requireAdmin, getRoleList);
router.put("/rolelist/:id", authenticateToken, requireAdmin, updateRoleUser);
router.get("/dsalist/search", authenticateToken, requireAdmin, searchDSA);
router.put("/dsalist/:id", authenticateToken, requireAdmin, updateDSAUser);
router.delete("/dsalist/:id", authenticateToken, requireAdmin, deleteDSAUser);

router.get("/contactus", authenticateToken, requireAdmin, getContactUs);
router.put(
  "/contactus/status/:enquiry_id",
  authenticateToken,
  requireAdmin,
  updateContactStatus
);

router.get("/tickets", authenticateToken, requireAdmin, getAllTickets);
router.put("/tickets/:id/solve", authenticateToken, requireAdmin, solveTicket);

// ✅ Get Unassigned DSAs
router.get(
  "/unassigned-dsas",
  authenticateToken,
  requireAdmin,
  getUnassignedDSAs
);

// ✅ Get RM List
router.get("/rmlist", authenticateToken, requireAdmin, getRMList);

// ✅ Assign DSA to RM (Admin Only)
router.put("/assign-dsa-to-rm", authenticateToken, requireAdmin, assignDSAToRM);

// ✅ Add New User with Role (Admin Only)
router.post("/add-role-user", authenticateToken, requireAdmin, addRoleUser);
export default router;
