import express from "express";


// Controllers
import userDashboard from "../../controllers/userController/userDashboard.controller.js";
import userPortfolio from "../../controllers/userController/userPortfolio.controller.js";
import userTransactions from "../../controllers/userController/userTransaction.controller.js";
import filterTransactions from "../../controllers/userController/userTransactionsFilter.controller.js";
import getUserShares from "../../controllers/userController/userShares.controller.js";

import {
  getUserProfile,
  updateUserProfile,
  changePassword,
  deleteAccount,
} from "../../controllers/userController/userProfile.controller.js";

import { addDematAccount } from "../../controllers/userController/demat.js";

const router = express.Router();

// ==========================
// DASHBOARD
// ==========================
router.get("/dashboard", userDashboard);

// ==========================
// PORTFOLIO
// ==========================
router.get("/portfolio", userPortfolio);

// ==========================
// TRANSACTIONS
// ==========================
router.get("/transactions", userTransactions);
router.get("/transactions/filter", filterTransactions);

// ==========================
// COMPANIES
// ==========================
router.get("/shares", getUserShares);

// ==========================
// PROFILE
// ==========================
router.get("/profile", getUserProfile);

router.put("/updateprofile", updateUserProfile);
router.put("/change-password", changePassword);
router.delete("/delete-account", deleteAccount);

// ==========================
// DEMAT
// ==========================
router.post("/demat/add", addDematAccount);

// ==========================
// LOGOUT
// ==========================
router.post("/logout", (req, res) => {
  res.json({
    success: true,
    message: "Logout successful. Please delete the token on client side.",
  });
});

export default router;
