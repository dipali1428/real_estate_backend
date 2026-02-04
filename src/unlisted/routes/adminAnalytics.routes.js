import express from "express";
import unlistedAuth from "../middleware/unlistedAuth.middleware.js";

// Analytics Controller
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
  getSharePriceTrends,
  getBuySellTrends,
} from "../controllers/adminController/adminAnalytics.controller.js";

const router = express.Router();

/* ===========================
   SHARES SUMMARY
=========================== */
router.get("/shares-summary", unlistedAuth(["UNLISTED_ADMIN"]), getSharesSummary);

/* ===========================
   RECENT TRANSACTIONS
=========================== */
router.get("/transactions/recent", unlistedAuth(["UNLISTED_ADMIN"]), getRecentTransactions);

/* ===========================
   PENDING SHARE UPDATES
=========================== */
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
   LOGS
=========================== */
router.get("/logs/shares", unlistedAuth(["UNLISTED_ADMIN"]), getShareUpdateLogs);
router.get("/logs/transactions", unlistedAuth(["UNLISTED_ADMIN"]), getTransactionLogs);

/* ===========================
   EXPORT CSV
=========================== */
router.get("/shares/export", unlistedAuth(["UNLISTED_ADMIN"]), exportSharesCSV);
router.get("/transactions/export", unlistedAuth(["UNLISTED_ADMIN"]), exportTransactionsCSV);

/* ===========================
   FILTER / SEARCH
=========================== */
router.get("/shares/filter", unlistedAuth(["UNLISTED_ADMIN"]), filterShares);
router.get("/transactions/filter", unlistedAuth(["UNLISTED_ADMIN"]), filterTransactions);

/* ===========================
   TREND / CHART DATA
=========================== */
router.get("/trends/share-price", unlistedAuth(["UNLISTED_ADMIN"]), getSharePriceTrends);
router.get("/trends/buy-sell", unlistedAuth(["UNLISTED_ADMIN"]), getBuySellTrends);

export default router;
