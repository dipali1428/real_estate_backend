import express from "express";

import { authenticateToken } from "../../middleware/authMiddleware.js";
import { requireAdmin } from "../../middleware/roleMiddleware.js";
import { generateCoupons, getCouponsDetails } from "../../controllers/AdminController/adminController.js";

const router = express.Router();

router.post("/generate-coupons", authenticateToken, requireAdmin, generateCoupons);
router.get("/get-coupons-details", authenticateToken, requireAdmin, getCouponsDetails);

export default router;