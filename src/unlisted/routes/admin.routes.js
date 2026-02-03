import express from "express";
import adminDashboard from "../controllers/adminController/adminDashboard.controller.js";
import {
  getAllCompanies,
  addCompany,
  updateCompany,
  deleteCompany,
} from "../controllers/adminController/adminCompany.controller.js";
import getAllUsers from "../controllers/adminController/adminUsers.controller.js";
import {
  getAllTransactions,
  getPendingTransactions,
  approveTransaction,
  rejectTransaction,
  addTransaction
} from "../controllers/adminController/adminTransactions.controller.js";

import unlistedAuth from "../middleware/unlistedAuth.middleware.js";

import {
  getAllShares,
  addShare,
  updateShare,
  deleteShare,
  uploadSharesCSV,
} from "../../unlisted/controllers/adminController/adminShares.controller.js";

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
import { getUserPortfolio } from "../controllers/adminController/adminUserPortfolio.controller.js";

const router = express.Router();

/* ===========================
   TEST ROUTE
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
router.get(
  "/companies",
  unlistedAuth(["UNLISTED_ADMIN"]),
  getAllCompanies
);

router.post(
  "/companies/add",
  unlistedAuth(["UNLISTED_ADMIN"]),
  addCompany
);

router.put(
  "/companies/update",
  unlistedAuth(["UNLISTED_ADMIN"]),
  updateCompany
);

router.delete(
  "/companies/delete",
  unlistedAuth(["UNLISTED_ADMIN"]),
  deleteCompany
);

/* ===========================
   USERS
=========================== */
router.get(
  "/users",
  unlistedAuth(["UNLISTED_ADMIN"]),
  getAllUsers
);

/* ===========================
   TRANSACTIONS
=========================== */
/* ===========================
   TRANSACTIONS
=========================== */
router.get("/transactions", unlistedAuth(["UNLISTED_ADMIN"]), getAllTransactions);
router.get("/transactions/pending", unlistedAuth(["UNLISTED_ADMIN"]), getPendingTransactions);

// NEW route for adding transactions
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
// CSV upload route
router.post("/shares/upload-csv", uploadSharesCSV);

/* ===========================
   NEW ANALYTICS & DASHBOARD ROUTES
=========================== */
router.get("/shares/summary", unlistedAuth(["UNLISTED_ADMIN"]), getSharesSummary);
router.get("/transactions/recent", unlistedAuth(["UNLISTED_ADMIN"]), getRecentTransactions);
router.get("/shares/pending-updates", unlistedAuth(["UNLISTED_ADMIN"]), getPendingShareUpdates);

/* ===========================
   BULK OPERATIONS
=========================== */
router.post("/shares/bulk-approve", unlistedAuth(["UNLISTED_ADMIN"]), bulkApproveShares);
router.post("/companies/bulk-delete", unlistedAuth(["UNLISTED_ADMIN"]), bulkDeleteCompanies);

/* ===========================
   ALERTS
=========================== */
router.get("/alerts/pending-transactions", unlistedAuth(["UNLISTED_ADMIN"]), getPendingTransactionAlerts);
router.get("/alerts/high-investment", unlistedAuth(["UNLISTED_ADMIN"]), getHighInvestmentShares);

/* ===========================
   LOGS / AUDIT
=========================== */
router.get("/logs/shares", unlistedAuth(["UNLISTED_ADMIN"]), getShareUpdateLogs);
router.get("/logs/transactions", unlistedAuth(["UNLISTED_ADMIN"]), getTransactionLogs);

/* ===========================
   EXPORT / REPORT
=========================== */
router.get("/shares/export", unlistedAuth(["UNLISTED_ADMIN"]), exportSharesCSV);
router.get("/transactions/export", unlistedAuth(["UNLISTED_ADMIN"]), exportTransactionsCSV);

/* ===========================
   FILTER / SEARCH
=========================== */
router.get("/shares/filter", unlistedAuth(["UNLISTED_ADMIN"]), filterShares);
router.get("/transactions/filter", unlistedAuth(["UNLISTED_ADMIN"]), filterTransactions);

router.get("/user/portfolio", getUserPortfolio);

export default router;
