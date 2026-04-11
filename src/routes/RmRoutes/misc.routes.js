import express from "express";

import { authenticateToken } from "../../middleware/authMiddleware.js";
import { getReferredDSAs } from "../../controllers/RmController/rmController.js";

const router = express.Router();

// Get My Referred DSAs
router.get("/get-mydsa", authenticateToken, getReferredDSAs);

export default router;