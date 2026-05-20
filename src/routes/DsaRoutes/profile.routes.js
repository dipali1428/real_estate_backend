import express from "express";

import { requireDsa, requireDsaAndCustomer, requireDsaAndBranchAndCustomer, requireDsaAndBranch } from "../../middleware/roleMiddleware.js";
import { authenticateToken } from "../../middleware/authMiddleware.js";

import { uploadProfileImageMiddleware } from "../../middleware/uploadAndCompress.js";
import { getProfile, getKycStatus, updateProfile, updateProfileImage, refreshToken, getReferralCode, createAgreement, getMyReferrals, validateCoupon } from "../../controllers/DsaController/dsaController.js";

const router = express.Router();

// Get Refresh token
router.get("/refresh-token", authenticateToken, refreshToken);

// Get Profile & kyc status
router.get("/profile", authenticateToken, requireDsaAndBranchAndCustomer, getProfile);
router.get("/profile/kyc-status", authenticateToken, requireDsaAndBranchAndCustomer, getKycStatus);
router.put("/profile", authenticateToken, requireDsaAndBranchAndCustomer, updateProfile);
router.put("/profile/image", authenticateToken, requireDsaAndBranchAndCustomer, uploadProfileImageMiddleware, updateProfileImage);

// Generate Referral Code & Get Referral User
router.get("/profile/share-referral", authenticateToken, getReferralCode);
router.get("/profile/get-referral-user", authenticateToken, getMyReferrals);

// Create Agreement
router.post("/profile/create-agreement", authenticateToken, requireDsaAndBranch, createAgreement);

// Validate Coupon
router.post("/profile/validate-coupon", authenticateToken, requireDsaAndBranch, validateCoupon);

export default router;
