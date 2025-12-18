import express from "express";
import { requireDsa } from "../../middleware/roleMiddleware.js";
import { authenticateToken } from "../../middleware/authMiddleware.js";
import {
  getLeads,
  getProfile,
  updateProfile,
  createReferralLead,
} from "../../controllers/DsaController/dsaController.js";

import {
  createSupportTicket,
  getMyTickets,
} from "../../controllers/supportController.js";

const router = express.Router();

// ✅ Get & Edit profile
router.get("/profile", authenticateToken, getProfile);
router.put("/profile", authenticateToken, updateProfile);

// ✅ Lead routes
router.get("/get-leads", authenticateToken, requireDsa, getLeads);

// ✅ Support Ticket routes
router.post("/support/ticket", authenticateToken, createSupportTicket);
router.get("/support/my-tickets", authenticateToken, getMyTickets);

// ✅ Create Referral Lead
router.post("/create-referral-lead", authenticateToken, createReferralLead);

export default router;
