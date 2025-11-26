import express from "express";
import {
  registerPartner,
  loginPartner,
  getProfile,
  updateProfile,
  verifyUser,
  updatePassword
} from "../controllers/authController.js";
import { authenticateToken } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", registerPartner);
router.post("/login", loginPartner);
router.post("/verify", verifyUser);
router.post("/update-password", updatePassword);

// ✅ Get profile
router.get("/profile", authenticateToken, getProfile);

// ✅ Edit profile
router.put("/profile", authenticateToken, updateProfile);

export default router;
