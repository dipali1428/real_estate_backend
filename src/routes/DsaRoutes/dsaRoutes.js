import express from "express";
import { requireDsa } from "../../middleware/roleMiddleware.js";
import { authenticateToken } from "../../middleware/authMiddleware.js";
import {
  getLeads,
  getProfile,
  updateProfile,
  createReferralLead,
  getAssignedRMForDSA,
} from "../../controllers/DsaController/dsaController.js";

import {
  createSupportTicket,
  getMyTickets,
} from "../../controllers/supportController.js";

const router = express.Router();

// ✅ Get & Edit profile
router.get("/profile", authenticateToken, requireDsa, getProfile);
router.put("/profile", authenticateToken, requireDsa, updateProfile);

// ✅ Lead routes
router.get("/get-leads", authenticateToken, requireDsa, getLeads);

// ✅ Support Ticket routes
router.post("/support/ticket", authenticateToken, requireDsa, createSupportTicket);
router.get("/support/my-tickets", authenticateToken, requireDsa, getMyTickets);

// ✅ Create Referral Lead
router.post("/create-referral-lead", authenticateToken, requireDsa, createReferralLead);

router.get("/get-assigned-rm", authenticateToken, requireDsa, getAssignedRMForDSA);

export default router;
