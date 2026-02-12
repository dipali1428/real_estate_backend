import express from "express";
import { getAllShares,getSharePriceGraph,getOverallMarketGraph, getTopMoversPublic } from "../controllers/adminController/adminShares.controller.js";
  import { createEnquiry } from '../controllers/adminController/enquiryController.js';
  import {
    getAllCompanies
  } from "../controllers/adminController/adminCompany.controller.js";
  

const router = express.Router();

// Public Shares Route

router.get("/check", (req, res) => {
  res.send("Public shares working");
});

 router.get("/", getAllShares);

router.post('/enquiries',  createEnquiry);

router.get("/:share_id/graph", getSharePriceGraph);


router.get("/graph", getOverallMarketGraph);

router.get("/companies",  getAllCompanies);
router.get("/top-movers", getTopMoversPublic);


export default router;
