import express from "express";
import {
  getAllPlans,
  getPlansByCategory,
  searchFDPlans
} from "../../../controller/investments/FD/fdController.js";
import { compareFDPlans } from "../../../controller/investments/FD/fdCompareController.js";

const router = express.Router();

/* ALL PLANS */
router.get("/plans", getAllPlans);

/* CATEGORY */
router.get("/category/:name", getPlansByCategory);

/* SEARCH */
router.get("/search/:name", searchFDPlans);

/*COMPARE*/
router.post("/compare", compareFDPlans);

export default router;