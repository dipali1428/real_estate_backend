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

// Analytics
import {
  getSharesSummary,
  getRecentTransactions,
  getPendingShareUpdates,
  bulkApproveShares,
  bulkDeleteCompanies,
  getPendingTransactionAlerts,
  getHighInvestmentShares,
  getShareUpdateLogs,
  getTransactionLogs,
  exportSharesCSV,
  exportTransactionsCSV,
  filterShares,
  filterTransactions,
} from "../controllers/adminController/adminAnalytics.controller.js";

// User Portfolio
import { getUserPortfolio } from "../controllers/adminController/adminUserPortfolio.controller.js";

// ✅ KYC (FIXED IMPORTS)
import {
  getAllKycRequests,
  getUserKycByUserId,
  approveKyc,
  rejectKyc,
} from "../controllers/adminController/adminKyc.controller.js";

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
router.get("/test", (req, res) => {
  res.send("Admin routes working ✅");
});

/* ===========================
   DASHBOARD
=========================== */
router.get(
  "/dashboard",
  unlistedAuth(["UNLISTED_ADMIN"]),
  adminDashboard
);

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
   ANALYTICS
=========================== */
router.get("/shares/summary", unlistedAuth(["UNLISTED_ADMIN"]), getSharesSummary);
router.get("/transactions/recent", unlistedAuth(["UNLISTED_ADMIN"]), getRecentTransactions);
router.get("/shares/pending-updates", unlistedAuth(["UNLISTED_ADMIN"]), getPendingShareUpdates);

/* ===========================
   BULK
=========================== */
router.post("/shares/bulk-approve", unlistedAuth(["UNLISTED_ADMIN"]), bulkApproveShares);
router.post("/companies/bulk-delete", unlistedAuth(["UNLISTED_ADMIN"]), bulkDeleteCompanies);

/* ===========================
   ALERTS
=========================== */
router.get("/alerts/pending-transactions", unlistedAuth(["UNLISTED_ADMIN"]), getPendingTransactionAlerts);
router.get("/alerts/high-investment", unlistedAuth(["UNLISTED_ADMIN"]), getHighInvestmentShares);

/* ===========================
   LOGS
=========================== */
router.get("/logs/shares", unlistedAuth(["UNLISTED_ADMIN"]), getShareUpdateLogs);
router.get("/logs/transactions", unlistedAuth(["UNLISTED_ADMIN"]), getTransactionLogs);

/* ===========================
   EXPORT
=========================== */
router.get("/shares/export", unlistedAuth(["UNLISTED_ADMIN"]), exportSharesCSV);
router.get("/transactions/export", unlistedAuth(["UNLISTED_ADMIN"]), exportTransactionsCSV);

/* ===========================
   FILTER
=========================== */
router.get("/shares/filter", unlistedAuth(["UNLISTED_ADMIN"]), filterShares);
router.get("/transactions/filter", unlistedAuth(["UNLISTED_ADMIN"]), filterTransactions);

/* ===========================
   USER PORTFOLIO
=========================== */
router.get("/user/portfolio", unlistedAuth(["UNLISTED_ADMIN"]), getUserPortfolio);

/* ===========================
   ✅ KYC (FINAL & CORRECT)
=========================== */
router.get("/kyc", unlistedAuth(["UNLISTED_ADMIN"]), getAllKycRequests);

router.get(
  "/kyc/:userId",
  unlistedAuth(["UNLISTED_ADMIN"]),
  getUserKycByUserId
);

router.put(
  "/kyc/:userId/approve",
  unlistedAuth(["UNLISTED_ADMIN"]),
  approveKyc
);

router.put(
  "/kyc/:userId/reject",
  unlistedAuth(["UNLISTED_ADMIN"]),
  rejectKyc
);

router.get(
  "/orders",
  unlistedAuth(["UNLISTED_ADMIN"]),
  getAllOrders
);

router.get(
  "/orders/pending",
  unlistedAuth(["UNLISTED_ADMIN"]),
  getPendingOrders
);

router.put(
  "/orders/:orderId/approve",
  unlistedAuth(["UNLISTED_ADMIN"]),
  approveOrder
);

router.put(
  "/orders/:orderId/reject",
  unlistedAuth(["UNLISTED_ADMIN"]),
  rejectOrder
);

export default router;
