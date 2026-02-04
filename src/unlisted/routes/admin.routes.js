import express from "express";
import unlistedAuth from "../middleware/unlistedAuth.middleware.js";

// Dashboard
import adminDashboard from "../controllers/adminController/adminDashboard.controller.js";

// Companies
import {
  getAllCompanies,
  addCompany,
  updateCompany,
  deleteCompany,
} from "../controllers/adminController/adminCompany.controller.js";

// Users
import getAllUsers from "../controllers/adminController/adminUsers.controller.js";

// Transactions
import {
  getAllTransactions,
  getPendingTransactions,
  approveTransaction,
  rejectTransaction,
  addTransaction,
} from "../controllers/adminController/adminTransactions.controller.js";

// Shares
import {
  getAllShares,
  addShare,
  updateShare,
  deleteShare,
  uploadSharesCSV,
} from "../controllers/adminController/adminShares.controller.js";

// User Portfolio
import { getUserPortfolio } from "../controllers/adminController/adminUserPortfolio.controller.js";

// ✅ KYC
import {
  getAllKycRequests,
  getUserKycByUserId,
  approveKyc,
  rejectKyc,
} from "../controllers/adminController/adminKyc.controller.js";

// Orders
import {
  getAllOrders,
  getPendingOrders,
  approveOrder,
  rejectOrder,
} from "../controllers/adminController/adminOrders.controller.js";

const router = express.Router();

/* ===========================
   TEST
=========================== */
router.get("/test", (req, res) => res.send("Admin routes working ✅"));

/* ===========================
   DASHBOARD
=========================== */
router.get("/dashboard", unlistedAuth(["UNLISTED_ADMIN"]), adminDashboard);

/* ===========================
   COMPANIES
=========================== */
router.get("/companies", unlistedAuth(["UNLISTED_ADMIN"]), getAllCompanies);
router.post("/companies/add", unlistedAuth(["UNLISTED_ADMIN"]), addCompany);
router.put("/companies/update", unlistedAuth(["UNLISTED_ADMIN"]), updateCompany);
router.delete("/companies/delete", unlistedAuth(["UNLISTED_ADMIN"]), deleteCompany);

/* ===========================
   USERS
=========================== */
router.get("/users", unlistedAuth(["UNLISTED_ADMIN"]), getAllUsers);

/* ===========================
   TRANSACTIONS
=========================== */
router.get("/transactions", unlistedAuth(["UNLISTED_ADMIN"]), getAllTransactions);
router.get("/transactions/pending", unlistedAuth(["UNLISTED_ADMIN"]), getPendingTransactions);
router.post("/transactions/add", unlistedAuth(["UNLISTED_ADMIN"]), addTransaction);
router.post("/transactions/approve", unlistedAuth(["UNLISTED_ADMIN"]), approveTransaction);
router.post("/transactions/reject", unlistedAuth(["UNLISTED_ADMIN"]), rejectTransaction);

/* ===========================
   SHARES
=========================== */
router.get("/shares", unlistedAuth(["UNLISTED_ADMIN"]), getAllShares);
router.post("/shares/add", unlistedAuth(["UNLISTED_ADMIN"]), addShare);
router.put("/shares/update", unlistedAuth(["UNLISTED_ADMIN"]), updateShare);
router.delete("/shares/delete", unlistedAuth(["UNLISTED_ADMIN"]), deleteShare);
router.post("/shares/upload-csv", unlistedAuth(["UNLISTED_ADMIN"]), uploadSharesCSV);

/* ===========================
   USER PORTFOLIO
=========================== */
router.get("/user/portfolio", unlistedAuth(["UNLISTED_ADMIN"]), getUserPortfolio);

/* ===========================
   ✅ KYC
=========================== */
router.get("/kyc", unlistedAuth(["UNLISTED_ADMIN"]), getAllKycRequests);
router.get("/kyc/:userId", unlistedAuth(["UNLISTED_ADMIN"]), getUserKycByUserId);
router.put("/kyc/:userId/approve", unlistedAuth(["UNLISTED_ADMIN"]), approveKyc);
router.put("/kyc/:userId/reject", unlistedAuth(["UNLISTED_ADMIN"]), rejectKyc);

/* ===========================
   ORDERS
=========================== */
router.get("/orders", unlistedAuth(["UNLISTED_ADMIN"]), getAllOrders);
router.get("/orders/pending", unlistedAuth(["UNLISTED_ADMIN"]), getPendingOrders);
router.put("/orders/:orderId/approve", unlistedAuth(["UNLISTED_ADMIN"]), approveOrder);
router.put("/orders/:orderId/reject", unlistedAuth(["UNLISTED_ADMIN"]), rejectOrder);

router.post("/logout", unlistedAuth(["UNLISTED_ADMIN"]), (req, res) => {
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
