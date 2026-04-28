import express from "express";
import { cashfreeWebhook } from "./cashfree.webhook.js";

const router = express.Router();

router.post("/payment/cashfree-webhook", express.raw({ type: "application/json" }), cashfreeWebhook);

export default router;