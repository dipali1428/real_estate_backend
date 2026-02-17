import pool from "../../../config/db.js";
import { Parser } from "json2csv";


/* ===========================
   SHARES SUMMARY
=========================== */
export const getSharesSummary = async (req, res) => {
  try {
    const sharesResult = await pool.query(`
      SELECT 
        COALESCE(SUM(min_lot_size), 0) AS total_shares,
        COALESCE(SUM(price * min_lot_size), 0) AS total_min_investment,
        COALESCE(MAX(price), 0) AS highest_price,
        COALESCE(MIN(price), 0) AS lowest_price
      FROM shares
    `);

    const companiesResult = await pool.query(`
      SELECT COUNT(*) AS total_companies 
      FROM shares
    `);

    const shareData = sharesResult.rows[0];
    const companyData = companiesResult.rows[0];

    res.json({
      success: true,
      totalCompanies: Number(companyData.total_companies),
      totalShares: Number(shareData.total_shares),
      totalMinInvestment: Number(shareData.total_min_investment),
      highestSharePrice: Number(shareData.highest_price),
      lowestSharePrice: Number(shareData.lowest_price),
    });

  } catch (err) {
    console.error("Shares Summary Error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to fetch shares summary",
    });
  }
};



/* ===========================
   RECENT TRANSACTIONS
=========================== */
export const getRecentTransactions = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        t.id AS txn_id,
        u.name AS user_name,
        s.shares_name AS company_name,
        t.type AS transaction_type,
        t.quantity,
        s.price,
        (t.quantity * s.price) AS total_amount,
        t.status,
        t.createdat AS timestamp
      FROM unlisted_transactions t
      LEFT JOIN tbl_registeredusers u ON u.id = t.user_id
      LEFT JOIN shares s ON s.id = t.share_id
      ORDER BY t.createdat DESC
      LIMIT 10
    `);

    res.json({
      success: true,
      data: result.rows
    });

  } catch (err) {
    console.error("Recent Transactions Error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to fetch recent transactions"
    });
  }
};


/* ===========================
   PENDING SHARE UPDATES
=========================== */
export const getPendingShareUpdates = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        id AS share_id,
        shares_name AS company_name,
        price,
        min_lot_size,
        (price * min_lot_size) AS min_investment,
        depository_applicable,
        updated_at AS requested_at
      FROM shares
      WHERE status = 'PENDING'
      ORDER BY updated_at DESC
    `);

    res.json({
      success: true,
      data: result.rows
    });

  } catch (err) {
    console.error("Pending Share Updates Error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to fetch pending share updates"
    });
  }
};


/* ===========================
   BULK APPROVE SHARES
=========================== */
export const bulkApproveShares = async (req, res) => {
  try {
    const { shareIds } = req.body; // expects array of IDs

    if (!Array.isArray(shareIds) || shareIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "shareIds array is required",
      });
    }

    const result = await pool.query(
      `
      UPDATE shares
      SET status = 'APPROVED',
          updated_at = NOW()
      WHERE id = ANY($1::int[])
      RETURNING id
      `,
      [shareIds]
    );

    res.json({
      success: true,
      message: "Shares approved successfully",
      updatedCount: result.rowCount,
      updatedIds: result.rows.map(r => r.id)
    });

  } catch (err) {
    console.error("Bulk Approve Shares Error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to approve shares",
    });
  }
};


/* ===========================
   BULK DELETE COMPANIES
=========================== */
export const bulkDeleteCompanies = async (req, res) => {
  try {
    const { companyIds } = req.body; // expects array of IDs
    if (!companyIds || !companyIds.length)
      return res.status(400).json({ message: "companyIds array is required" });

    await pool.query(`DELETE FROM unlisted_companies WHERE id = ANY($1::int[])`, [companyIds]);
    res.json({ message: "Companies deleted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

/* ===========================
   ALERTS
=========================== */
export const getPendingTransactionAlerts = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT COUNT(*) AS pending_transactions 
      FROM unlisted_transactions 
      WHERE status='PENDING'
    `);
    res.json({ pendingTransactions: Number(result.rows[0].pending_transactions) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

export const getHighInvestmentShares = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT s.id AS share_id, c.name AS company_name, s.price, s.quantity, s.min_investment
      FROM unlisted_shares s
      JOIN unlisted_companies c ON c.id = s.company_id
      WHERE s.min_investment > 100000
    `);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

/* ===========================
   LOGS / AUDIT
=========================== */
export const getShareUpdateLogs = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        id,
        shares_name AS company_name,
        price,
        min_lot_size,
        updated_at
      FROM shares
      ORDER BY updated_at DESC
      LIMIT 20
    `);

    res.json({
      success: true,
      data: result.rows
    });

  } catch (err) {
    console.error("Share Update Logs Error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to fetch share updates"
    });
  }
};



export const getTransactionLogs = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT t.id AS txn_id, u.name AS user_name, c.name AS company_name, 
             t.quantity, s.price, (t.quantity * s.price) AS total_amount, t.status, t.updatedat
      FROM unlisted_transactions t
      LEFT JOIN unlisted_users u ON u.id = t.user_id
      LEFT JOIN unlisted_shares s ON s.id = t.share_id
      LEFT JOIN unlisted_companies c ON c.id = s.company_id
      ORDER BY t.updatedat DESC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

/* ===========================
   CSV EXPORT
=========================== */
export const exportSharesCSV = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id AS share_id, company_id, price, quantity, min_lot_size, min_investment, depository, createdat, updatedat
      FROM shares
    `);

    const parser = new Parser({
      fields: ["share_id", "company_id", "price", "quantity", "min_lot_size", "min_investment", "depository", "createdat", "updatedat"]
    });
    const csv = parser.parse(result.rows);

    res.header("Content-Type", "text/csv");
    res.attachment("shares.csv");
    res.send(csv);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

export const exportTransactionsCSV = async (req, res) => {
  try {
    const result = await pool.query(`SELECT * FROM unlisted_transactions`);
    const parser = new Parser();
    const csv = parser.parse(result.rows);

    res.header("Content-Type", "text/csv");
    res.attachment("transactions.csv");
    res.send(csv);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

/* ===========================
   FILTER / SEARCH
=========================== */
export const filterShares = async (req, res) => {
  try {
    const { minPrice, maxPrice, minInvestment, depository } = req.query;
    const conditions = [];
    const values = [];
    let idx = 1;

    if (minPrice) { conditions.push(`s.price >= $${idx++}`); values.push(minPrice); }
    if (maxPrice) { conditions.push(`s.price <= $${idx++}`); values.push(maxPrice); }
    if (minInvestment) { conditions.push(`s.min_investment >= $${idx++}`); values.push(minInvestment); }
    if (depository) { conditions.push(`s.depository = $${idx++}`); values.push(depository); }

    const query = `
      SELECT s.id AS share_id, c.name AS company_name, s.price, s.quantity, s.min_lot_size, s.min_investment, s.depository
      FROM unlisted_shares s
      JOIN unlisted_companies c ON c.id = s.company_id
      ${conditions.length ? "WHERE " + conditions.join(" AND ") : ""}
      ORDER BY s.createdat DESC
    `;

    const result = await pool.query(query, values);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

export const filterTransactions = async (req, res) => {
  try {
    const { status, startDate, endDate } = req.query;
    const conditions = [];
    const values = [];
    let idx = 1;

    if (status) { conditions.push(`t.status = $${idx++}`); values.push(status); }
    if (startDate) { conditions.push(`t.createdat >= $${idx++}`); values.push(startDate); }
    if (endDate) { conditions.push(`t.createdat <= $${idx++}`); values.push(endDate); }

    const query = `
      SELECT t.id AS txn_id, u.name AS user_name, c.name AS company_name, t.type AS transaction_type,
             t.quantity, s.price, (t.quantity * s.price) AS total_amount, t.status, t.createdat
      FROM unlisted_transactions t
      LEFT JOIN unlisted_users u ON u.id = t.user_id
      LEFT JOIN unlisted_shares s ON s.id = t.share_id
      LEFT JOIN unlisted_companies c ON c.id = s.company_id
      ${conditions.length ? "WHERE " + conditions.join(" AND ") : ""}
      ORDER BY t.createdat DESC
    `;

    const result = await pool.query(query, values);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};
/* ===========================
   BUY / SELL TRENDS
   For charts in frontend
=========================== */
export const getBuySellTrends = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        DATE(t.createdat) AS date,
        t.type AS transaction_type,
        SUM(t.quantity * s.price) AS total_amount
      FROM unlisted_transactions t
      JOIN unlisted_shares s ON s.id = t.share_id
      GROUP BY DATE(t.createdat), t.type
      ORDER BY DATE(t.createdat) ASC
    `);

    const trends = {};

    result.rows.forEach(row => {
      const date = row.date.toISOString().split("T")[0];

      if (!trends[date]) {
        trends[date] = { BUY: 0, SELL: 0 };
      }

      trends[date][row.transaction_type.toUpperCase()] =
        Number(row.total_amount);
    });

    res.json(trends);
  } catch (err) {
    console.error("Buy/Sell Trends Error:", err);
    res.status(500).json({ error: err.message });
  }
};

export const getSharePriceTrends = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT DATE(updated_at) AS date,
             AVG(price) AS avg_price
      FROM shares
      GROUP BY DATE(updated_at)
      ORDER BY DATE(updated_at) ASC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};
