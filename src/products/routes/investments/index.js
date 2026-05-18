import express from "express";

import mfRoutes from "./mutual-funds/mfRoutes.js";
import pmsRoutes from "./pms/pmsRoutes.js";
import fdRoutes from "./FD/fdRoutes.js";
import bondRoutes from "./bonds/bondRoutes.js"
import realEstateRoutes from './realestate/realestateRoutes.js';
import meetingRoutes from "./nps/meetingRoutes.js";
import ncdRoutes from "./ncd/ncdRoutes.js";
import aifRoutes from "./aif/aifRoutes.js";
const router = express.Router();

router.use("/mutual-funds", mfRoutes);
router.use("/pms-funds", pmsRoutes);
router.use("/fd", fdRoutes);
router.use("/bonds",bondRoutes);
router.use("/realestate", realEstateRoutes);
router.use('/npsMeetings', meetingRoutes);
router.use("/ncd", ncdRoutes);
router.use("/aif", aifRoutes);

export default router;