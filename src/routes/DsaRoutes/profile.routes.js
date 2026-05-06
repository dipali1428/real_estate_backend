import express from "express";

import { requireDsa, requireDsaAndCustomer, requireDsaAndRMAndBranch } from "../../middleware/roleMiddleware.js";
import { authenticateToken } from "../../middleware/authMiddleware.js";

import { uploadProfileImageMiddleware } from "../../middleware/uploadAndCompress.js";
import { getProfile, getKycStatus, updateProfile, updateProfileImage, refreshToken, getReferralCode, createAgreement, getMyReferrals, validateCoupon } from "../../controllers/DsaController/dsaController.js";

const router = express.Router();

// Get Refresh token
router.get("/refresh-token", authenticateToken, refreshToken);

// Get Profile & kyc status
router.get("/profile", authenticateToken, requireDsaAndCustomer, getProfile);
router.get("/profile/kyc-status", authenticateToken, requireDsaAndCustomer, getKycStatus);
router.put("/profile", authenticateToken, requireDsa, updateProfile);
router.put("/profile/image", authenticateToken, requireDsaAndCustomer, uploadProfileImageMiddleware, updateProfileImage);

// Generate Referral Code & Get Referral User
router.get("/profile/share-referral", authenticateToken, requireDsaAndRMAndBranch, getReferralCode);
router.get("/profile/get-referral-user", authenticateToken, requireDsa, getMyReferrals);

// Create Agreement
router.post("/profile/create-agreement", authenticateToken, requireDsa, createAgreement);

// Validate Coupon
router.post("/profile/validate-coupon", authenticateToken, requireDsa, validateCoupon);

export default router;
