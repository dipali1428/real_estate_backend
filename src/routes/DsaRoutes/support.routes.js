import express from "express";
import { requireDsaAndRMAndBranch } from "../../middleware/roleMiddleware.js";
import { authenticateToken } from "../../middleware/authMiddleware.js";
import { createSupportTicket, getMyTickets } from "../../controllers/supportController.js";

const router = express.Router();

// Support Ticket routes
router.post("/support/ticket", authenticateToken, requireDsaAndRMAndBranch, createSupportTicket);
router.get("/support/my-tickets", authenticateToken, requireDsaAndRMAndBranch, getMyTickets);

export default router;