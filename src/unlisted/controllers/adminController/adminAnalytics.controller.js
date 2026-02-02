import pool from "../.././../config/db.js"; 
// Your PostgreSQL connection pool

/* ==========================
   SHARES SUMMARY
========================== */
export const getSharesSummary = async (req, res) => {
  try {
    const totalSharesResult = await pool.query(
      `SELECT SUM(quantity) as total_shares, 
              SUM(min_investment) as total_min_investment,
              MAX(price) as highest_price,
              MIN(price) as lowest_price
       FROM shares`
    );

    const totalCompaniesResult = await pool.query(
      `SELECT COUNT(*) as total_companies FROM companies`
    );

    res.json({
      totalCompanies: Number(totalCompaniesResult.rows[0].total_companies),
      totalShares: Number(totalSharesResult.rows[0].total_shares),
      totalMinInvestment: Number(totalSharesResult.rows[0].total_min_investment),
      highestSharePrice: Number(totalSharesResult.rows[0].highest_price),
      lowestSharePrice: Number(totalSharesResult.rows[0].lowest_price),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

/* ==========================
   RECENT TRANSACTIONS
========================== */
export const getRecentTransactions = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT t.*, u.name as user_name, s.company_name 
       FROM transactions t
       JOIN users u ON t.user_id = u.id
       JOIN shares s ON t.share_id = s.id
       ORDER BY t.created_at DESC
       LIMIT 10`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

/* ==========================
   PENDING SHARE UPDATES
========================== */
export const getPendingShareUpdates = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM shares WHERE status = 'PENDING'`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

/* ==========================
   BULK APPROVE SHARES
========================== */
export const bulkApproveShares = async (req, res) => {
  try {
    const { shareIds } = req.body; // expects array of IDs
    const query = `UPDATE shares SET status='APPROVED' WHERE id = ANY($1::uuid[])`;
    await pool.query(query, [shareIds]);
    res.json({ message: "Shares approved successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

/* ==========================
   BULK DELETE COMPANIES
========================== */
export const bulkDeleteCompanies = async (req, res) => {
  try {
    const { companyIds } = req.body; // expects array of IDs
    const query = `DELETE FROM companies WHERE id = ANY($1::uuid[])`;
    await pool.query(query, [companyIds]);
    res.json({ message: "Companies deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

/* ==========================
   ALERTS
========================== */
export const getPendingTransactionAlerts = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT COUNT(*) as pending_transactions FROM transactions WHERE status='PENDING'`
    );
    res.json({ pendingTransactions: Number(result.rows[0].pending_transactions) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getHighInvestmentShares = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM shares WHERE min_investment > 100000`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

/* ==========================
   LOGS / AUDIT
========================== */
export const getShareUpdateLogs = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT name, updated_by, updated_at FROM shares ORDER BY updated_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getTransactionLogs = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT t.id, u.name as user_name, s.company_name, t.amount, t.status, t.updated_at
       FROM transactions t
       JOIN users u ON t.user_id = u.id
       JOIN shares s ON t.share_id = s.id
       ORDER BY t.updated_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

/* ==========================
   CSV EXPORT
========================== */
import { Parser } from "json2csv";

export const exportSharesCSV = async (req, res) => {
  try {
    const result = await pool.query(`SELECT id, company_id, price, quantity, createdat AS created_at, updatedat AS updated_at, min_lot_size, min_investment, depository FROM unlisted_shares`);
    
    const fields = ["id","company_id","price","quantity","created_at","updated_at","min_lot_size","min_investment","depository"];
    const parser = new Parser({ fields });
    const csv = parser.parse(result.rows);

    res.header("Content-Type", "text/csv");
    res.attachment("shares.csv");
    res.send(csv);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


export const exportTransactionsCSV = async (req, res) => {
  try {
    const result = await pool.query(`SELECT * FROM transactions`);
    const parser = new Parser();
    const csv = parser.parse(result.rows);

    res.header("Content-Type", "text/csv");
    res.attachment("transactions.csv");
    res.send(csv);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

/* ==========================
   FILTER / SEARCH
========================== */
export const filterShares = async (req, res) => {
  try {
    const { minPrice, maxPrice, minInvestment, depository } = req.query;
    const conditions = [];
    const values = [];
    let idx = 1;

    if (minPrice) { conditions.push(`price >= $${idx++}`); values.push(minPrice); }
    if (maxPrice) { conditions.push(`price <= $${idx++}`); values.push(maxPrice); }
    if (minInvestment) { conditions.push(`min_investment >= $${idx++}`); values.push(minInvestment); }
    if (depository) { conditions.push(`depository = $${idx++}`); values.push(depository); }

    const query = `SELECT * FROM shares ${conditions.length ? "WHERE " + conditions.join(" AND ") : ""}`;
    const result = await pool.query(query, values);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const filterTransactions = async (req, res) => {
  try {
    const { status, startDate, endDate } = req.query;
    const conditions = [];
    const values = [];
    let idx = 1;

    if (status) { conditions.push(`status = $${idx++}`); values.push(status); }
    if (startDate) { conditions.push(`created_at >= $${idx++}`); values.push(startDate); }
    if (endDate) { conditions.push(`created_at <= $${idx++}`); values.push(endDate); }

    const query = `SELECT * FROM transactions ${conditions.length ? "WHERE " + conditions.join(" AND ") : ""}`;
    const result = await pool.query(query, values);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
