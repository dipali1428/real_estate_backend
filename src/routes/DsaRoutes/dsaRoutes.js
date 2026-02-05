import express from "express";
import { requireDsa } from "../../middleware/roleMiddleware.js";
import { authenticateToken } from "../../middleware/authMiddleware.js";
import {
  getReferralLeads,
  getDetailLeads,
  getProfile,
  updateProfile,
  createReferralLead,
  createDetailLead,
  getAssignedRMForDSA,
  uploadDetailLeadDocument,
  getAllDocuments,
  getClientDetails,
  getSignedUrl,
  verifyPanAndUpdateProfile,
  verifyBankPennyDrop,
} from "../../controllers/DsaController/dsaController.js";
import { uploadAndCompress } from "../../middleware/uploadAndCompress.js";
import {
  createSupportTicket,
  getMyTickets,
} from "../../controllers/supportController.js";

const router = express.Router();

// ✅ Get & Edit profile
router.get("/profile", authenticateToken, requireDsa, getProfile);
router.put("/profile", authenticateToken, requireDsa, updateProfile);

// ✅ Lead routes
router.get("/get-leads", authenticateToken, requireDsa, getReferralLeads);
router.get("/get-my-detail-leads", authenticateToken, requireDsa, getDetailLeads);

// ✅ Support Ticket routes
router.post("/support/ticket", authenticateToken, requireDsa, createSupportTicket);
router.get("/support/my-tickets", authenticateToken, requireDsa, getMyTickets);

// ✅ Create Referral Lead
router.post("/create-referral-lead", authenticateToken, requireDsa, createReferralLead);

// ✅ Create Detail Lead
router.post("/create-detail-lead", authenticateToken, requireDsa, createDetailLead);
router.get("/detail-lead/:leadId/all-documents", authenticateToken, requireDsa, getAllDocuments);
router.post("/detail-leads/:leadId/documents", authenticateToken, uploadAndCompress, uploadDetailLeadDocument);
router.get("/detail-lead-documents/:documentId/signed-url", authenticateToken, getSignedUrl);
router.get("/all-client-detail", authenticateToken, requireDsa, getClientDetails)

router.get("/get-assigned-rm", authenticateToken, requireDsa, getAssignedRMForDSA);

router.post("/verify-pan", authenticateToken, requireDsa, verifyPanAndUpdateProfile);

router.post("/verify-bank", authenticateToken, requireDsa, verifyBankPennyDrop);
export default router;
