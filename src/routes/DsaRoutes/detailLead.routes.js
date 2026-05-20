import express from "express";

import { requireDsa, requireDsaAndRMAndCustomerAndBranch } from "../../middleware/roleMiddleware.js";
import { authenticateToken } from "../../middleware/authMiddleware.js";
import { createDetailLead, getDetailLeads, getAllDocuments, uploadDetailLeadDocument, getSignedUrl, getCompletedDetailLeads } from "../../controllers/DsaController/dsaController.js";
import { uploadAndCompress } from "../../middleware/uploadAndCompress.js";

const router = express.Router();

// Get & Create Detail Lead
router.post("/create-detail-lead", authenticateToken, requireDsaAndRMAndCustomerAndBranch, createDetailLead);
router.get("/get-my-detail-leads", authenticateToken, requireDsaAndRMAndCustomerAndBranch, getDetailLeads);
router.get("/detail-lead/:leadId/all-documents", authenticateToken, requireDsaAndRMAndCustomerAndBranch, getAllDocuments);
router.post("/detail-leads/:leadId/documents", authenticateToken, requireDsaAndRMAndCustomerAndBranch, uploadAndCompress, uploadDetailLeadDocument);
router.get("/detail-lead-documents/:documentId/signed-url", authenticateToken, requireDsaAndRMAndCustomerAndBranch, getSignedUrl);
router.get("/get-completed-detail-leads", authenticateToken, requireDsaAndRMAndCustomerAndBranch, getCompletedDetailLeads);

export default router;