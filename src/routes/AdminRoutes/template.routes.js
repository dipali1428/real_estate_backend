import express from "express";

import { authenticateToken } from "../../middleware/authMiddleware.js";
import { requireAdmin, requiredAdminAndRM } from "../../middleware/roleMiddleware.js";
import { getCampaigns } from "../../controllers/DsaController/dsaController.js";

import { uploadCampaignImage, createCampaign, uploadPayoutGrid, uploadPayoutGridFile } from "../../middleware/uploadAndCompress.js";
import { deleteCampaign, getPayoutGrids, deletePayoutGrid } from "../../controllers/AdminController/adminController.js";

const router = express.Router();

// Campaign Route 
router.post("/upload-campaign", authenticateToken, requireAdmin, uploadCampaignImage, createCampaign);
router.get("/campaigns", authenticateToken, requireAdmin, getCampaigns);
router.delete("/campaigns/:id", authenticateToken, requireAdmin, deleteCampaign);

// Payout Grids
router.post("/upload-payout-grid", authenticateToken, requiredAdminAndRM, uploadPayoutGridFile, uploadPayoutGrid);
router.get("/payout-grids", authenticateToken, requiredAdminAndRM, getPayoutGrids);
router.delete("/payout-grid/:id", authenticateToken, requiredAdminAndRM, deletePayoutGrid);

export default router;