import express from "express";

import { authenticateToken } from "../../middleware/authMiddleware.js";
import { requireAdminAndDirector } from "../../middleware/roleMiddleware.js";

import { getAllTickets, solveTicket } from "../../controllers/AdminController/adminController.js";

const router = express.Router();

router.get("/tickets", authenticateToken, requireAdminAndDirector, getAllTickets);
router.put("/tickets/:id/solve", authenticateToken, requireAdminAndDirector, solveTicket);

export default router;