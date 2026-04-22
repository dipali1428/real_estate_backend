import express from "express";

import { authenticateToken } from "../../middleware/authMiddleware.js";
import { requireAdmin, requireAdminAndDirector, requireAdminAndHR, requiredAdminAccounts } from "../../middleware/roleMiddleware.js";
import { getCibilRequests, getCibilPrefillLogs, getAllCarrerApplication, getRMList, getPlaybookRequests, downloadDsaAgreement } from "../../controllers/AdminController/adminController.js";

const router = express.Router();

// Get CIBIL Requests
router.get("/get-cibil-request", authenticateToken, requireAdminAndDirector, getCibilRequests);
router.get("/get-prefill-logs", authenticateToken, requireAdminAndDirector, getCibilPrefillLogs);

// Get Carrer Application Enquiries 
router.get("/career-applications", authenticateToken, requireAdminAndHR, getAllCarrerApplication);

// Get RM List
router.get("/rmlist", authenticateToken, requireAdmin, getRMList);

router.get("/get-agreement-requests", authenticateToken, requiredAdminAccounts, getPlaybookRequests);
router.get("/get-completed-agreements/:request_uuid", authenticateToken, requiredAdminAccounts, downloadDsaAgreement);

export default router;