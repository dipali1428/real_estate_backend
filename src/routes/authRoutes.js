import express from "express";
import { registerPartner, loginPartner, getProfile } from "../controllers/authController.js";
import { authenticateToken } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", registerPartner);
router.post("/login", loginPartner);

// ✅ Protected route: Get profile
router.get("/profile", authenticateToken, getProfile);

export default router;
