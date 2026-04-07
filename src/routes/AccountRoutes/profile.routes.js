import express from "express";

import { authenticateToken } from "../../middleware/authMiddleware.js";
import { requiredAccounts } from "../../middleware/roleMiddleware.js";

import { getAccountsProfile } from "../../controllers/AccountsController/accountController.js";

const router = express.Router();

router.get("/accountProfile", authenticateToken, requiredAccounts, getAccountsProfile);

export default router;