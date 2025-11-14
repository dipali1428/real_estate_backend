import express from "express";
import { checkCibilScore } from "../controllers/cibilController.js";

const router = express.Router();

// 🔹 POST → /api/cibil/check
router.post("/check", checkCibilScore);

export default router;
