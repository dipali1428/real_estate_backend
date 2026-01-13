import express from "express";
import { authenticateToken } from "../../middleware/authMiddleware.js";
import {
  getReferralLeads,
  getIncomingAssignedLeads,
  getOutgoingReferralLeads,
  getReferredDSAs,
  getRMProfile,
  updateRMProfile,
  getIncomingCustomerDetailLeads,
  getCustomerDetailLeadDocuments,
} from "../../controllers/RmController/rmController.js";

const router = express.Router();
router.get("/get-referral-leads", authenticateToken, getReferralLeads);
router.get("/get-incoming-assigned-lead", authenticateToken, getIncomingAssignedLeads);
router.get("/get-outgoing-assigned-lead", authenticateToken, getOutgoingReferralLeads);
router.get("/get-mydsa", authenticateToken, getReferredDSAs);
router.get("/get-rm-profile", authenticateToken, getRMProfile);
router.put("/update-profile", authenticateToken, updateRMProfile);
router.get("/customer-detail-leads",authenticateToken,getIncomingCustomerDetailLeads);
router.get("/customer-detail-lead-documents/:leadId",authenticateToken,getCustomerDetailLeadDocuments);
export default router;
