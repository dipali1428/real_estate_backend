import express from "express";
import { createCustomerDetailLead } from "../controllers/publicController.js";

const router = express.Router();

router.post("/create-customer-detail-lead", createCustomerDetailLead);

export default router;