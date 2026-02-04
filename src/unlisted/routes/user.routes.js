import express from "express";
import unlistedAuth from "../middleware/unlistedAuth.middleware.js";

// Controllers
import userDashboard from "../controllers/userController/userDashboard.controller.js";
import userPortfolio from "../controllers/userController/userPortfolio.controller.js";
import userTransactions from "../controllers/userController/userTransaction.controller.js";
import getAllCompanies from "../controllers/userController/userCompany.controller.js";
import filterTransactions from "../controllers/userController/userTransactionsFilter.controller.js";
import { userProfile } from "../controllers/userController/userProfile.controller.js";
import kycUpload from "../middleware/kycUpload.middleware.js";

// KYC Controller
import {
  getUserKyc,
  submitUserKyc,
} from "../controllers/userController/userKyc.controller.js";

// Orders Controller
import {
  placeBuyOrder,
  placeSellOrder,
  getUserOrders,
} from "../controllers/userController/userOrders.controller.js";

const router = express.Router();

// ==========================
// DASHBOARD
// ==========================
router.get("/dashboard", unlistedAuth(["UNLISTED_USER"]), userDashboard);

// ==========================
// PORTFOLIO
// ==========================
router.get("/portfolio", unlistedAuth(["UNLISTED_USER"]), userPortfolio);

// ==========================
// TRANSACTIONS
// ==========================
router.get("/transactions", unlistedAuth(["UNLISTED_USER"]), userTransactions);
router.get("/transactions/filter", unlistedAuth(["UNLISTED_USER"]), filterTransactions);

// ==========================
// COMPANIES
// ==========================
router.get("/companies", unlistedAuth(["UNLISTED_USER"]), getAllCompanies);

// ==========================
// PROFILE
// ==========================
router.get("/profile", unlistedAuth(["UNLISTED_USER"]), userProfile);

// ==========================
// KYC
// ==========================
router.get("/kyc", unlistedAuth(["UNLISTED_USER"]), getUserKyc);

router.post(
  "/kyc",
  unlistedAuth(["UNLISTED_USER"]),
  kycUpload.fields([
    { name: "pan", maxCount: 1 },
    { name: "id_proof", maxCount: 1 },
    { name: "address", maxCount: 1 },
    { name: "bank", maxCount: 1 },
  ]),
  submitUserKyc
);

// ==========================
// ORDERS (BUY / SELL)
// ==========================
router.post("/orders/buy", unlistedAuth(["UNLISTED_USER"]), placeBuyOrder);
router.post("/orders/sell", unlistedAuth(["UNLISTED_USER"]), placeSellOrder);
router.get("/orders", unlistedAuth(["UNLISTED_USER"]), getUserOrders);
// ==========================
// LOGOUT
// ==========================
router.post("/logout", unlistedAuth(["UNLISTED_USER"]), (req, res) => {
  try {
    // For JWT, logout is mostly frontend action (delete token)
    // Optionally, you can implement a blacklist if required
    res.json({
      success: true,
      message: "Logout successful. Please delete the token on client side.",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Logout failed",
    });
  }
});

export default router;
