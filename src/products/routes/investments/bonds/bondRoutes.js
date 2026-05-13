import express from "express";
import { getAllBonds } from "../../../controller/investments/bonds/bondController.js";

const router = express.Router();

// 🔥 REAL API (IMPORTANT)
router.get("/all", getAllBonds);

export default router;