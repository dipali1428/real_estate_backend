import express from "express";

import { requireDsaAndBranch } from "../../middleware/roleMiddleware.js";
import { authenticateToken } from "../../middleware/authMiddleware.js";

import { createPaymentOrder, verifyPayment, markPaymentFailed } from "../../controllers/DsaController/dsaController.js";

const router = express.Router();

// Create Payment Order & Verify Payment
router.post("/payment/create-payment-order", authenticateToken, requireDsaAndBranch, createPaymentOrder);
router.post("/payment/verify-payment", authenticateToken, requireDsaAndBranch, verifyPayment);
router.post("/payment/mark-payment-failed", authenticateToken, requireDsaAndBranch, markPaymentFailed);

export default router;
