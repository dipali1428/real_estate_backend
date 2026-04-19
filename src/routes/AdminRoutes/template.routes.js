import express from "express";

import { authenticateToken } from "../../middleware/authMiddleware.js";
import { requireAdmin } from "../../middleware/roleMiddleware.js";
import { getCampaigns } from "../../controllers/DsaController/dsaController.js";
import { uploadCampaignImage, createCampaign } from "../../middleware/uploadAndCompress.js";
import { deleteCampaign } from "../../controllers/AdminController/adminController.js";

const router = express.Router();

router.post("/upload-campaign", authenticateToken, requireAdmin, uploadCampaignImage, createCampaign);
router.get("/campaigns", authenticateToken, requireAdmin, getCampaigns);
router.delete("/campaigns/:id", authenticateToken, requireAdmin, deleteCampaign);

export default router;