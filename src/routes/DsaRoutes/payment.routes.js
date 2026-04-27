import express from "express";

import { requireDsa } from "../../middleware/roleMiddleware.js";
import { authenticateToken } from "../../middleware/authMiddleware.js";

import { createPaymentOrder, verifyPayment, cashfreeWebhook, markPaymentFailed } from "../../controllers/DsaController/dsaController.js";

const router = express.Router();

// Create Payment Order & Verify Payment
router.post("/payment/create-payment-order", authenticateToken, requireDsa, createPaymentOrder);
router.get("/payment/verify-payment/:order_id", authenticateToken, requireDsa, verifyPayment);
router.post("/payment/cashfree-webhook", express.raw({ type: "application/json" }), cashfreeWebhook);
router.post("/payment/mark-payment-failed", authenticateToken, requireDsa, markPaymentFailed);

export default router;
