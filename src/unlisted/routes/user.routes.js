import express from "express";
import userDashboard from "../controllers/userController/userDashboard.controller.js";
import userPortfolio from "../controllers/userController/userPortfolio.controller.js";
import userTransactions from "../controllers/userController/userTransaction.controller.js";
import getAllCompanies from "../controllers/userController/userCompany.controller.js";
import unlistedAuth from "../middleware/unlistedAuth.middleware.js";

const router = express.Router();

router.get("/dashboard", unlistedAuth(['UNLISTED_USER']), userDashboard);
router.get("/portfolio", unlistedAuth(['UNLISTED_USER']), userPortfolio);
router.get("/transactions", unlistedAuth(['UNLISTED_USER']), userTransactions);
router.get("/companies", unlistedAuth(['UNLISTED_USER']), getAllCompanies);

export default router;
