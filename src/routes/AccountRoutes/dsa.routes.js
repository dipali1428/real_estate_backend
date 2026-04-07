import express from "express";

import { authenticateToken } from "../../middleware/authMiddleware.js";
import { requiredAccounts } from "../../middleware/roleMiddleware.js";

import { getDSAKYCStatus } from "../../controllers/AccountsController/accountController.js";

const router = express.Router();

router.get("/dsa-kyc-status", authenticateToken, requiredAccounts, getDSAKYCStatus);

export default router;