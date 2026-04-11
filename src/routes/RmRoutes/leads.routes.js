import express from "express";

import { authenticateToken } from "../../middleware/authMiddleware.js";
import {
    getReferralLeads,
    getIncomingAssignedLeads,
    getOutgoingReferralLeads,
    getMyDetailLeads,
    getIncomingDetailLeads,
    getOutgoingDetailLead,
    acceptDetailLead,
    rejectDetailLead,
    updateReferralLeadStatus,
    updateDetailLeadStatus,
    getIncomingCustomerDetailLeads,
    getCustomerDetailLeadDocuments,
} from "../../controllers/RmController/rmController.js";

const router = express.Router();

// Referral Leads
router.get("/get-referral-leads", authenticateToken, getReferralLeads);
router.put("/:leadId/referral-status", authenticateToken, updateReferralLeadStatus);
router.get("/get-incoming-assigned-lead", authenticateToken, getIncomingAssignedLeads);
router.get("/get-outgoing-assigned-lead", authenticateToken, getOutgoingReferralLeads);

// Detail Leads
router.get("/get-my-detail-lead", authenticateToken, getMyDetailLeads);
router.put("/:leadId/detail-lead-status", authenticateToken, updateDetailLeadStatus);
router.get("/get-incoming-detail-lead", authenticateToken, getIncomingDetailLeads);
router.get("/get-outgoing-detail-lead", authenticateToken, getOutgoingDetailLead);

// Accept/Reject Detail Lead
router.post("/detail-leads/:id/accept", authenticateToken, acceptDetailLead);
router.post("/detail-leads/:id/reject", authenticateToken, rejectDetailLead);

// Customer Detail Leads
router.get("/customer-detail-leads", authenticateToken, getIncomingCustomerDetailLeads);
router.get("/customer-detail-lead-documents/:leadId", authenticateToken, getCustomerDetailLeadDocuments);

export default router;