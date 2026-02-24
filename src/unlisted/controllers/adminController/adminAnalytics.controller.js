import pool from '../../../config/db.js';
import {Parser} from 'json2csv';

/* ===========================
   SHARES SUMMARY
=========================== */
export const getSharesSummary = async (req, res) => {
  try {
    const sharesResult = await pool.query (`
      SELECT 
        COALESCE(SUM(min_lot_size), 0) AS total_shares,
        COALESCE(SUM(price * min_lot_size), 0) AS total_min_investment,
        COALESCE(MAX(price), 0) AS highest_price,
        COALESCE(MIN(price), 0) AS lowest_price
      FROM shares
    `);

    const companiesResult = await pool.query (`
      SELECT COUNT(*) AS total_companies 
      FROM shares
    `);

    const shareData = sharesResult.rows[0];
    const companyData = companiesResult.rows[0];

    res.json ({
      success: true,
      totalCompanies: Number (companyData.total_companies),
      totalShares: Number (shareData.total_shares),
      totalMinInvestment: Number (shareData.total_min_investment),
      highestSharePrice: Number (shareData.highest_price),
      lowestSharePrice: Number (shareData.lowest_price),
    });
  } catch (err) {
    console.error ('Shares Summary Error:', err);
    res.status (500).json ({
      success: false,
      message: 'Failed to fetch shares summary',
    });
  }
};

/* ===========================
   ALERTS
=========================== */

export const getHighInvestmentShares = async (req, res) => {
  try {
    const result = await pool.query (`
      SELECT s.id AS share_id, c.name AS company_name, s.price, s.quantity, s.min_investment
      FROM unlisted_shares s
      JOIN unlisted_companies c ON c.id = s.company_id
      WHERE s.min_investment > 100000
    `);
    res.json (result.rows);
  } catch (err) {
    console.error (err);
    res.status (500).json ({error: err.message});
  }
};

/* ===========================
   CSV EXPORT
=========================== */

export const exportSharesCSV = async (req, res) => {
  try {
    const query = `
      SELECT 
        id,
        shares_name,
        logo_url,
        price,
        depository_applicable,
        min_lot_size,
        clean_name,
        is_active,
        status,
        created_at,
        updated_at
      FROM shares
      ORDER BY id ASC
    `;

    const {rows} = await pool.query (query);

    const fields = [
      'id',
      'shares_name',
      'logo_url',
      'price',
      'depository_applicable',
      'min_lot_size',
      'clean_name',
      'is_active',
      'status',
      'created_at',
      'updated_at',
    ];

    const parser = new Parser ({fields});
    const csv = parser.parse (rows);

    res.setHeader ('Content-Type', 'text/csv');
    res.setHeader (
      'Content-Disposition',
      'attachment; filename=unlisted_shares.csv'
    );

    return res.status (200).send (csv);
  } catch (error) {
    console.error ('Export Shares CSV Error:', error);

    return res.status (500).json ({
      success: false,
      message: 'Failed to export shares CSV',
      error: error.message,
    });
  }
};

export const exportTransactionsCSV = async (req, res) => {
  try {
    const result = await pool.query (`SELECT * FROM unlisted_transactions`);
    const parser = new Parser ();
    const csv = parser.parse (result.rows);

    res.header ('Content-Type', 'text/csv');
    res.attachment ('transactions.csv');
    res.send (csv);
  } catch (err) {
    console.error (err);
    res.status (500).json ({error: err.message});
  }
};

/* ===========================
   FILTER / SEARCH
=========================== */
export const filterShares = async (req, res) => {
  try {
    const {minPrice, maxPrice, minLotSize, depository, status} = req.query;

    const conditions = [];
    const values = [];
    let idx = 1;

    if (minPrice) {
      conditions.push (`price >= $${idx++}`);
      values.push (minPrice);
    }

    if (maxPrice) {
      conditions.push (`price <= $${idx++}`);
      values.push (maxPrice);
    }

    if (minLotSize) {
      conditions.push (`min_lot_size >= $${idx++}`);
      values.push (minLotSize);
    }

    if (depository) {
      conditions.push (`depository_applicable = $${idx++}`);
      values.push (depository);
    }

    if (status) {
      conditions.push (`status = $${idx++}`);
      values.push (status);
    }

    const query = `
      SELECT 
        id,
        shares_name,
        price,
        min_lot_size,
        depository_applicable,
        status,
        created_at,
        updated_at
      FROM shares
      ${conditions.length ? 'WHERE ' + conditions.join (' AND ') : ''}
      ORDER BY created_at DESC
    `;

    const {rows} = await pool.query (query, values);

    return res.status (200).json ({
      success: true,
      totalRecords: rows.length,
      data: rows,
    });
  } catch (error) {
    console.error ('Filter Shares Error:', error);

    return res.status (500).json ({
      success: false,
      message: 'Failed to filter shares',
      error: error.message,
    });
  }
};

export const filterTransactions = async (req, res) => {
  try {
    const {status, startDate, endDate} = req.query;
    const conditions = [];
    const values = [];
    let idx = 1;

    if (status) {
      conditions.push (`t.status = $${idx++}`);
      values.push (status);
    }
    if (startDate) {
      conditions.push (`t.createdat >= $${idx++}`);
      values.push (startDate);
    }
    if (endDate) {
      conditions.push (`t.createdat <= $${idx++}`);
      values.push (endDate);
    }

    const query = `
      SELECT t.id AS txn_id, u.name AS user_name, c.name AS company_name, t.type AS transaction_type,
             t.quantity, s.price, (t.quantity * s.price) AS total_amount, t.status, t.createdat
      FROM unlisted_transactions t
      LEFT JOIN unlisted_users u ON u.id = t.user_id
      LEFT JOIN unlisted_shares s ON s.id = t.share_id
      LEFT JOIN unlisted_companies c ON c.id = s.company_id
      ${conditions.length ? 'WHERE ' + conditions.join (' AND ') : ''}
      ORDER BY t.createdat DESC
    `;

    const result = await pool.query (query, values);
    res.json (result.rows);
  } catch (err) {
    console.error (err);
    res.status (500).json ({error: err.message});
  }
};
/* ===========================
   BUY / SELL TRENDS
   For charts in frontend
=========================== */
export const getBuySellTrends = async (req, res) => {
  try {
    const result = await pool.query (`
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

    result.rows.forEach (row => {
      const date = row.date.toISOString ().split ('T')[0];

      if (!trends[date]) {
        trends[date] = {BUY: 0, SELL: 0};
      }

      trends[date][row.transaction_type.toUpperCase ()] = Number (
        row.total_amount
      );
    });

    res.json (trends);
  } catch (err) {
    console.error ('Buy/Sell Trends Error:', err);
    res.status (500).json ({error: err.message});
  }
};

export const getSharePriceTrends = async (req, res) => {
  try {
    const result = await pool.query (`
      SELECT DATE(updated_at) AS date,
             AVG(price) AS avg_price
      FROM shares
      GROUP BY DATE(updated_at)
      ORDER BY DATE(updated_at) ASC
    `);
    res.json (result.rows);
  } catch (err) {
    console.error (err);
    res.status (500).json ({error: err.message});
  }
};
