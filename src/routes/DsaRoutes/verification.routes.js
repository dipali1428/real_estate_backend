import express from "express";

import { requireDsa, requireDsaAndCustomer, requireDsaAndRMAndCustomerAndBranch } from "../../middleware/roleMiddleware.js";
import { authenticateToken } from "../../middleware/authMiddleware.js";

import { sendEmailOtp, verifyEmailOtp, verifyPanAndUpdateProfile, generateAadhaarOtp, verifyAadhaarOtp, verifyPanAadhaarLink, verifyBankPennyDrop, verifyGST, verifyCompanyAndDirectors } from "../../controllers/DsaController/dsaController.js";

import { savePartnershipFirmAddress, verifyPanAndCreatePartner, verifyAadhaarOtpForDirector, verifyPanAadhaarLinkForDirector, generateAadhaarOtpForDirector, deletePartnershipPartner } from "../../controllers/DsaController/partnership.Controller.js";

const router = express.Router();

// Step 1: Mobile (mobile is verifie at the time of sign up) & Email verification
router.post("/send-email-otp", authenticateToken, requireDsaAndRMAndCustomerAndBranch, sendEmailOtp);
router.post("/verify-email-otp", authenticateToken, requireDsaAndRMAndCustomerAndBranch, verifyEmailOtp);

// Step 2: Pan , Aadhaar + Pan-aadharr link
router.post("/verify-pan", authenticateToken, requireDsaAndRMAndCustomerAndBranch, verifyPanAndUpdateProfile);
router.post("/aadhaar/generate-otp", authenticateToken, requireDsaAndRMAndCustomerAndBranch, generateAadhaarOtp);
router.post("/aadhaar/verify-otp", authenticateToken, requireDsaAndRMAndCustomerAndBranch, verifyAadhaarOtp);
router.post("/verify-pan-aadhaar-link", authenticateToken, requireDsaAndRMAndCustomerAndBranch, verifyPanAadhaarLink);

// Step 3: Bank + GST
router.post("/verify-bank", authenticateToken, requireDsaAndRMAndCustomerAndBranch, verifyBankPennyDrop);
router.post("/verify-gst", authenticateToken, requireDsaAndRMAndCustomerAndBranch, verifyGST);

// For PVT ,LLP , Partnership firms - Additional KYC verification routes 
router.post("/verify-company-and-directors", authenticateToken, requireDsa, verifyCompanyAndDirectors);

// For PartnerShip Firm
router.post("/partnership/add-partners-office-address", authenticateToken, requireDsa, savePartnershipFirmAddress);
router.post("/partnership/verify-pan-add-partnership", authenticateToken, requireDsa, verifyPanAndCreatePartner);
router.post("/partnership/aadhaar/generate-otp", authenticateToken, requireDsa, generateAadhaarOtpForDirector);
router.post("/partnership/aadhaar/verify-otp", authenticateToken, requireDsa, verifyAadhaarOtpForDirector);
router.post("/partnership/verify-pan-aadhaar-link", authenticateToken, requireDsa, verifyPanAadhaarLinkForDirector);
router.delete("/partnership/delete-partner/:partner_id", authenticateToken, requireDsa, deletePartnershipPartner);

export default router;