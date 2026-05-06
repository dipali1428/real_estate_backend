import express from "express";
import { cashfreeWebhook } from "./cashfree.webhook.js";

const router = express.Router();

router.post("/payment/cashfree", cashfreeWebhook);

export default router;