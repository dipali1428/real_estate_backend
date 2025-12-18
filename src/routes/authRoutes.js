import express from "express";
import {
  registerPartner,
  loginPartner,
  verifyUser,
  updatePassword,
} from "../controllers/authController.js";

const router = express.Router();

router.post("/register", registerPartner);
router.post("/login", loginPartner);
router.post("/verify", verifyUser);
router.post("/update-password", updatePassword);

export default router;
