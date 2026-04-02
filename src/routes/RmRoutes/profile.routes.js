import express from "express";

import { authenticateToken } from "../../middleware/authMiddleware.js";
import { getRMProfile, updateRMProfile } from "../../controllers/RmController/rmController.js";

const router = express.Router();

router.get("/get-rm-profile", authenticateToken, getRMProfile);
router.put("/update-profile", authenticateToken, updateRMProfile);

export default router;