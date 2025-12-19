import express from "express";
import { authenticateToken } from "../../middleware/authMiddleware.js";
import {
  getReferralLeads,
  getReferredDSAs,
  getRMProfile,
} from "../../controllers/RmController/rmController.js";

const router = express.Router();
router.get("/get-referral-leads", authenticateToken, getReferralLeads);
router.get("/get-mydsa", authenticateToken, getReferredDSAs);
router.get("/leadmanager/profile", authenticateToken, getRMProfile);

export default router;
