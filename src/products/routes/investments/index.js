import express from "express";

import mfRoutes from "./mutual-funds/mfRoutes.js";
import pmsRoutes from "./pms/pmsRoutes.js"

const router = express.Router();

// MF Route
router.use("/mutual-funds", mfRoutes);

// PMS Route
router.use("/pms-funds", pmsRoutes);

export default router;