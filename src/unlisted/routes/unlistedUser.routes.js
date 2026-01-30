import express from "express";
import { userTransactions, buyShares, sellShares } from "../controllers/userController/userTransaction.controller.js";
import { userCompanies } from "../controllers/userController/userCompany.controller.js";
import userDashboard from "../controllers/userController/userDashboard.controller.js";
import userPortfolio from "../controllers/userController/userPortfolio.controller.js";
import unlistedAuth from "../middleware/unlistedAuth.middleware.js";

const router = express.Router();

// dashboard
router.get("/dashboard", unlistedAuth(['UNLISTED_USER']), userDashboard);

// portfolio
router.get("/portfolio", unlistedAuth(['UNLISTED_USER']), userPortfolio);

// transactions
router.get("/transactions", unlistedAuth(['UNLISTED_USER']), userTransactions);

// buy/sell
router.post("/transactions/buy", unlistedAuth(['UNLISTED_USER']), buyShares);
router.post("/transactions/sell", unlistedAuth(['UNLISTED_USER']), sellShares);

// companies
router.get("/companies", unlistedAuth(['UNLISTED_USER']), userCompanies);

export default router;
