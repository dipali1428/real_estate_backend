import express from "express";
import { createCustomerDetailLead, getMarketIndices, searchMutualFunds, getFundDetails, submitCareerApplication } from "../controllers/publicController.js";

const router = express.Router();

// Create Customer Detail Lead From Website
router.post("/create-customer-detail-lead", createCustomerDetailLead);

// Career Application
router.post("/submit-career-application", submitCareerApplication);

// Mutual Fund routes
router.get('/indices', getMarketIndices);
router.get('/search', searchMutualFunds);
router.get('/:schemeCode', getFundDetails);


export default router;