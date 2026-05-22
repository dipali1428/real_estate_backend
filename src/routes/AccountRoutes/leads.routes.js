import express from "express";

import { authenticateToken } from "../../middleware/authMiddleware.js";
import { requiredAccounts } from "../../middleware/roleMiddleware.js";

import { getCompletedDetailLeads, getCompletedReferralLeads, updateDetailLeadConfirmStatus, updateReferralLeadConfirmStatus } from "../../controllers/AccountsController/accountController.js";

import { getAllDetailLeads, exportDetailLeads, updateDetailLead } from "../../controllers/AccountsController/detailLead.Controller.js";

const router = express.Router();

router.get("/completed-detail-leads", authenticateToken, requiredAccounts, getCompletedDetailLeads);
router.get("/completed-referral-leads", authenticateToken, requiredAccounts, getCompletedReferralLeads);
router.put("/detail-leads/:leadId/confirm-status", authenticateToken, requiredAccounts, updateDetailLeadConfirmStatus);
router.put("/referral-leads/:leadId/confirm-status", authenticateToken, requiredAccounts, updateReferralLeadConfirmStatus);

// Get Detail Leads
router.get("/get-all-final-detail-leads", authenticateToken, requiredAccounts, getAllDetailLeads);
router.put("/get-all-final-detail-leads/:id", authenticateToken, requiredAccounts, updateDetailLead);
router.get("/get-all-final-detail-leads/export", authenticateToken, requiredAccounts, exportDetailLeads);

export default router;