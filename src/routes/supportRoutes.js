import express from "express";
import {
  createSupportTicket,
  getMyTickets,
} from "../controllers/supportController.js";
import { authenticateToken } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/ticket", authenticateToken, createSupportTicket);
router.get("/my-tickets", authenticateToken, getMyTickets);

export default router;
