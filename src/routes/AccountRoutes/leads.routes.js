import express from "express";

import { authenticateToken } from "../../middleware/authMiddleware.js";
import { requiredAccounts } from "../../middleware/roleMiddleware.js";
import { getCompletedDetailLeads, getCompletedReferralLeads, updateDetailLeadConfirmStatus, updateReferralLeadConfirmStatus } from "../../controllers/AccountsController/accountController.js";

const router = express.Router();

router.get("/completed-detail-leads", authenticateToken, requiredAccounts, getCompletedDetailLeads);
router.get("/completed-referral-leads", authenticateToken, requiredAccounts, getCompletedReferralLeads);
router.put("/detail-leads/:leadId/confirm-status", authenticateToken, requiredAccounts, updateDetailLeadConfirmStatus);
router.put("/referral-leads/:leadId/confirm-status", authenticateToken, requiredAccounts, updateReferralLeadConfirmStatus);

export default router;
