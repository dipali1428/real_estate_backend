import pool from "../../../config/db.js";
import { Parser } from "json2csv";

/* ===========================
   SHARES SUMMARY
=========================== */
export const getSharesSummary = async (req, res) => {
  try {
    const totalSharesResult = await pool.query(`
      SELECT SUM(quantity) AS total_shares, 
             SUM(min_investment) AS total_min_investment,
             MAX(price) AS highest_price,
             MIN(price) AS lowest_price
      FROM unlisted_shares
    `);

    const totalCompaniesResult = await pool.query(`
      SELECT COUNT(*) AS total_companies FROM unlisted_companies
    `);

    res.json({
      totalCompanies: Number(totalCompaniesResult.rows[0].total_companies),
      totalShares: Number(totalSharesResult.rows[0].total_shares),
      totalMinInvestment: Number(totalSharesResult.rows[0].total_min_investment),
      highestSharePrice: Number(totalSharesResult.rows[0].highest_price),
      lowestSharePrice: Number(totalSharesResult.rows[0].lowest_price),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

/* ===========================
   RECENT TRANSACTIONS
=========================== */
export const getRecentTransactions = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT t.id AS txn_id, u.name AS user_name, c.name AS company_name,
             t.type AS transaction_type, t.quantity, s.price,
             (t.quantity * s.price) AS total_amount, t.status, t.createdat AS timestamp
      FROM unlisted_transactions t
      LEFT JOIN unlisted_users u ON u.id = t.user_id
      LEFT JOIN unlisted_shares s ON s.id = t.share_id
      LEFT JOIN unlisted_companies c ON c.id = s.company_id
      ORDER BY t.createdat DESC
      LIMIT 10
    `);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

/* ===========================
   PENDING SHARE UPDATES
=========================== */
export const getPendingShareUpdates = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT s.id AS share_id, c.name AS company_name, s.price, s.quantity,
             s.min_lot_size, s.min_investment, s.depository, s.updatedat AS requested_at
      FROM unlisted_shares s
      JOIN unlisted_companies c ON c.id = s.company_id
      WHERE s.status = 'PENDING'
      ORDER BY s.updatedat DESC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

/* ===========================
   BULK APPROVE SHARES
=========================== */
export const bulkApproveShares = async (req, res) => {
  try {
    const { shareIds } = req.body; // expects array of IDs
    if (!shareIds || !shareIds.length)
      return res.status(400).json({ message: "shareIds array is required" });

    await pool.query(
      `UPDATE unlisted_shares SET status='APPROVED', updatedat=NOW() WHERE id = ANY($1::int[])`,
      [shareIds]
    );

    res.json({ message: "Shares approved successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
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
        us.id,
        c.name AS company_name,
        us.price,
        us.quantity,
        us.updatedat AS updated_at
      FROM unlisted_shares us
      JOIN unlisted_companies c ON us.company_id = c.id
      ORDER BY us.updatedat DESC
      LIMIT 20
    `);

    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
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
      FROM unlisted_shares
    `);

    const parser = new Parser({
      fields: ["share_id","company_id","price","quantity","min_lot_size","min_investment","depository","createdat","updatedat"]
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
    // Group transactions by date and type
    const result = await pool.query(`
      SELECT 
        DATE(createdat) AS date,
        type AS transaction_type,
        SUM(quantity * s.price) AS total_amount
      FROM unlisted_transactions t
      JOIN unlisted_shares s ON s.id = t.share_id
      GROUP BY DATE(createdat), type
      ORDER BY DATE(createdat) ASC
    `);

    // Transform into frontend-friendly format
    const trends = {};
    result.rows.forEach(row => {
      const date = row.date.toISOString().split('T')[0];
      if (!trends[date]) trends[date] = { BUY: 0, SELL: 0 };
      trends[date][row.transaction_type.toUpperCase()] = Number(row.total_amount);
    });

    res.json(trends);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};
export const getSharePriceTrends = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT DATE(createdat) AS date,
             AVG(price) AS avg_price
      FROM unlisted_shares
      GROUP BY DATE(createdat)
      ORDER BY DATE(createdat) ASC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};
