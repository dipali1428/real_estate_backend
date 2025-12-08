import express from "express";
import { authenticateToken } from "../../middleware/authMiddleware.js";
import { requireAdmin } from "../../middleware/roleMiddleware.js";

import {
  getDSAList,
  searchDSA,
  getContactUs,
  getAdminProfile,
  getAllTickets,
  updateDSAUser,
  deleteDSAUser,
} from "../../controllers/AdminController/adminController.js";

const router = express.Router();

router.get("/adminProfile", authenticateToken, requireAdmin, getAdminProfile);

router.get("/dsalist", authenticateToken, requireAdmin, getDSAList);
router.get("/dsalist/search", authenticateToken, requireAdmin, searchDSA);
router.put("/dsalist/:id", authenticateToken, requireAdmin, updateDSAUser);
router.delete("/dsalist/:id", authenticateToken, requireAdmin, deleteDSAUser);

router.get("/contactus", authenticateToken, getContactUs);

router.get("/tickets", authenticateToken, getAllTickets);

export default router;
