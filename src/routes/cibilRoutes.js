import express from "express";
import { checkCibilScore, downloadCibilReport, preCheckCibilRequest } from "../controllers/cibilController.js";

const router = express.Router();

// 🔹 POST → PRE-CHECK CIBIL REQUEST
router.post("/precheck", preCheckCibilRequest);

// 🔹 POST → CHECK CIBIL SCORE
router.post("/check", checkCibilScore);

// 🔹 GET → DOWNLOAD CIBIL REPORT
router.get("/report/:id/download", downloadCibilReport)

export default router;
