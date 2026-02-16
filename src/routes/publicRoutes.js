import express from "express";
import { createCustomerDetailLead, getMarketIndices, searchMutualFunds, getFundDetails } from "../controllers/publicController.js";

const router = express.Router();

// Create Customer Detail Lead From Website
router.post("/create-customer-detail-lead", createCustomerDetailLead);

// Mutual Fund routes
router.get('/indices', getMarketIndices);
router.get('/search', searchMutualFunds);
router.get('/:schemeCode', getFundDetails);


export default router;