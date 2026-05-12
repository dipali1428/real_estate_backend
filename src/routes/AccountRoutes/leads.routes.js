import express from "express";

import { authenticateToken } from "../../middleware/authMiddleware.js";
import { requiredAccounts } from "../../middleware/roleMiddleware.js";
import {
  getCompletedDetailLeads,
  getCompletedReferralLeads,
} from "../../controllers/AccountsController/accountController.js";

const router = express.Router();

router.get(
  "/completed-detail-leads",
  authenticateToken,
  requiredAccounts,
  getCompletedDetailLeads,
);

router.get(
  "/completed-referral-leads",
  authenticateToken,
  requiredAccounts,
  getCompletedReferralLeads,
);

export default router;
