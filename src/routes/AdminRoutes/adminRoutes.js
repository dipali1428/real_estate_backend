import express from "express";
import { authenticateToken } from "../../middleware/authMiddleware.js";
// import { requireAdmin } from "../../middleware/roleMiddleware.js";
import { getDSAList } from "../../controllers/AdminController/adminController.js";

const router = express.Router();

router.get("/dsalist", authenticateToken, getDSAList);

export default router;
