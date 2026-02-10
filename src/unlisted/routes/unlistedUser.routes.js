import express from "express";
import { userTransactions, buyShares, sellShares } from "../controllers/userController/userTransaction.controller.js";
import { userCompanies } from "../controllers/userController/userCompany.controller.js";
import userDashboard from "../controllers/userController/userDashboard.controller.js";
import userPortfolio from "../controllers/userController/userPortfolio.controller.js";
import unlistedAuth from "../middleware/unlistedAuth.middleware.js";
import {authenticateToken} from "../../middleware/authMiddleware.js"
import {requireUnlistedUser} from "../../middleware/roleMiddleware.js"

const router = express.Router();

// dashboard
router.get("/dashboard", authenticateToken,requireUnlistedUser, userDashboard);

// portfolio
router.get("/portfolio", authenticateToken,requireUnlistedUser, userPortfolio);

// transactions
router.get("/transactions", authenticateToken,requireUnlistedUser, userTransactions);

// buy/sell
router.post("/transactions/buy", authenticateToken,requireUnlistedUser, buyShares);
router.post("/transactions/sell", authenticateToken,requireUnlistedUser, sellShares);

// companies
router.get("/companies", authenticateToken,requireUnlistedUser, userCompanies);

export default router;
