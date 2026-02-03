import express from "express";
import unlistedAuth from "../middleware/unlistedAuth.middleware.js";

// Controllers
import userDashboard from "../controllers/userController/userDashboard.controller.js";
import userPortfolio from "../controllers/userController/userPortfolio.controller.js";
import userTransactions from "../controllers/userController/userTransaction.controller.js";
import getAllCompanies from "../controllers/userController/userCompany.controller.js";
import filterTransactions from "../controllers/userController/userTransactionsFilter.controller.js";
import { userProfile } from "../controllers/userController/userProfile.controller.js"; // <-- import profile controller

const router = express.Router();

// Dashboard
router.get("/dashboard", unlistedAuth(["UNLISTED_USER"]), userDashboard);

// Portfolio
router.get("/portfolio", unlistedAuth(["UNLISTED_USER"]), userPortfolio);

// Transactions
router.get("/transactions", unlistedAuth(["UNLISTED_USER"]), userTransactions);
router.get("/transactions/filter", unlistedAuth(["UNLISTED_USER"]), filterTransactions);

// Companies
router.get("/companies", unlistedAuth(["UNLISTED_USER"]), getAllCompanies);

// Profile
router.get("/profile", unlistedAuth(["UNLISTED_USER"]), userProfile); // <-- new route

export default router;
