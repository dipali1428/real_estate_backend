import express from "express";

import { authenticateToken } from "../../middleware/authMiddleware.js";
import { requireDsa } from "../../middleware/roleMiddleware.js";

import { getCampaigns, getDownloadUrl, getPayoutGrids, downloadPayoutGrid } from "../../controllers/DsaController/dsaController.js";

const router = express.Router();

// Template Route
router.get("/campaigns", authenticateToken, requireDsa, getCampaigns);
router.get("/campaigns/download/:id", authenticateToken, requireDsa, getDownloadUrl);

// Payout Grids Route
router.get("/payout-grids", authenticateToken, requireDsa, getPayoutGrids);
router.get("/payout-grids/download/:id", authenticateToken, requireDsa, downloadPayoutGrid);

export default router;