import express from "express";
import { getAllNCDs } from "../../../controller/investments/ncd/ncdController.js";

const router = express.Router();

router.get("/all", getAllNCDs);

export default router;
