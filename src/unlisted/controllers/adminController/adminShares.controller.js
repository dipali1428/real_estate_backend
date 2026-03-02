import pool from '../../../config/db.js';
import multer from 'multer';
import xlsx from 'xlsx';
import fs from 'fs';
import path from 'path';

/* ===========================
   FILE UPLOAD CONFIG
=========================== */
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) =>
    cb(null, Date.now() + path.extname(file.originalname)),
});

const uploadFile = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowedExt = ['.xls', '.xlsx'];
    if (
      !allowedExt.includes(path.extname(file.originalname).toLowerCase())
    ) {
      return cb(new Error('Only XLS/XLSX files are allowed'));
    }
    cb(null, true);
  },
}).single('file');

/* ===========================
   GET ALL SHARES
=========================== */
export const getAllShares = async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM tbl_shares ORDER BY updated_at DESC'
    );
    res.json(rows);
  } catch (err) {
    console.error('GET SHARES ERROR:', err);
    res.status(500).json({ message: 'Failed to fetch shares' });
  }
};

/* ===========================
   ADD SINGLE SHARE
=========================== */
export const addShare = async (req, res) => {
  try {
    const {
      shares_name,
      logo_url,
      price,
      min_lot_size,
      depository_applicable,
    } = req.body;

    if (!shares_name || price == null) {
      return res
        .status(400)
        .json({ message: 'Shares Name and Price are required' });
    }

    const result = await pool.query(
      `
      INSERT INTO tbl_shares
        (shares_name, logo_url, price, depository_applicable, min_lot_size, created_at, updated_at)
      VALUES ($1,$2,$3,$4,$5,NOW(),NOW())
      ON CONFLICT (shares_name)
      DO UPDATE SET
        price = EXCLUDED.price,
        logo_url = COALESCE(EXCLUDED.logo_url, shares.logo_url),
        min_lot_size = COALESCE(EXCLUDED.min_lot_size, shares.min_lot_size),
        depository_applicable = COALESCE(EXCLUDED.depository_applicable, shares.depository_applicable),
        updated_at = NOW()
      RETURNING id
      `,
      [
        shares_name,
        logo_url || null,
        price,
        depository_applicable || null,
        min_lot_size || null,
      ]
    );

    res.json({
      message: 'Share added/updated successfully',
      id: result.rows[0].id,
    });
  } catch (err) {
    console.error('ADD SHARE ERROR:', err);
    res.status(500).json({ message: 'Failed to add share' });
  }
};

/* ===========================
   UPDATE SINGLE SHARE
=========================== */
export const updateShare = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'Share ID is required',
      });
    }

    const {
      shares_name,
      logo_url,
      price,
      min_lot_size,
      depository_applicable,
    } = req.body;

    // Convert numeric fields safely
    const numericPrice = price !== undefined && price !== null && price !== ''
      ? Number(price)
      : null;

    const numericLotSize = min_lot_size !== undefined &&
      min_lot_size !== null &&
      min_lot_size !== ''
      ? Number(min_lot_size)
      : null;

    const result = await pool.query(
      `
      UPDATE shares SET
        shares_name = COALESCE($1, shares_name),
        logo_url = COALESCE($2, logo_url),
        price = COALESCE($3, price),
        min_lot_size = COALESCE($4, min_lot_size),
        depository_applicable = COALESCE($5, depository_applicable),
        updated_at = NOW()
      WHERE id = $6
      RETURNING *
      `,
      [
        shares_name ? shares_name.trim() : null,
        logo_url ? logo_url.trim() : null,
        numericPrice,
        numericLotSize,
        depository_applicable ? depository_applicable.trim() : null,
        id,
      ]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Share not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Share updated successfully',
      data: result.rows[0],
    });
  } catch (err) {
    console.error('UPDATE SHARE ERROR:', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to update share',
    });
  }
};

/* ===========================
   DELETE SINGLE SHARE
=========================== */
export const deleteShare = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'DELETE FROM tbl_shares WHERE id = $1 RETURNING id',
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Share not found' });
    }

    res.json({ message: 'Share deleted successfully' });
  } catch (err) {
    console.error('DELETE SHARE ERROR:', err);
    res.status(500).json({ message: 'Failed to delete share' });
  }
};

/* ===========================
   BULK UPLOAD (ONE FILE → SHARES + HISTORY)
=========================== */
export const uploadSharesWithHistory = async (req, res) => {
  uploadFile(req, res, async err => {
    if (err) return res.status(400).json({ message: err.message });
    if (!req.file)
      return res.status(400).json({ message: 'Excel file is required' });

    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      const workbook = xlsx.readFile(req.file.path);
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = xlsx.utils.sheet_to_json(sheet);

      let processed = 0;
      let skipped = 0;

      const excelShareNames = [];

      for (const rawRow of rows) {
        const shares_name = (rawRow['Shares Name'] || '')
          .toString()
          .replace(/\s+/g, ' ')
          .trim()
          .toUpperCase();

        const price = parseFloat(
          (rawRow['Price'] || '').toString().replace(/[^0-9.]/g, '')
        );

        if (!shares_name || isNaN(price) || price <= 0) {
          skipped++;
          continue;
        }

        // Store normalized lowercase name for later comparison
        excelShareNames.push(shares_name.toLowerCase().trim());

        const logo_url = rawRow['Logo URL'] || null;
        const min_lot_size = rawRow['Minimum Lot Size'] != null
          ? Number(rawRow['Minimum Lot Size'])
          : null;
        const depository_applicable = rawRow['Depository Applicable'] || null;

        let shareId;

        // ✅ ADD THIS
        const existing = await client.query(
          `SELECT id FROM tbl_shares WHERE shares_name = $1`,
          [shares_name]
        );

        if (existing.rows.length > 0) {
          shareId = existing.rows[0].id;

          if (isMasterFile) {
            const min_lot_size = Number(rawRow['Minimum Lot Size']);

            if (!min_lot_size || isNaN(min_lot_size) || min_lot_size <= 0) {
              skipped++;
              continue;
            }

            await client.query(
              `UPDATE tbl_shares
                SET price = $1,
                min_lot_size = $2,
                updated_at = NOW()
                WHERE id = $3`,
              [price, min_lot_size, shareId]
            );
          }

        } else {

          if (!isMasterFile) {
            skipped++;
            continue;
          }

          const min_lot_size = Number(rawRow['Minimum Lot Size']);

          if (!min_lot_size || isNaN(min_lot_size) || min_lot_size <= 0) {
            skipped++;
            continue;
          }

          const insert = await client.query(
            `INSERT INTO tbl_shares
            (shares_name, price, min_lot_size, is_active, created_at, updated_at)
            VALUES ($1,$2,$3,true,NOW(),NOW())
            RETURNING id`,
            [shares_name, price, min_lot_size]
          );

          shareId = insert.rows[0].id;
        }

        await client.query(
          `INSERT INTO tbl_share_price_history (share_id, price, price_date)
           VALUES ($1, $2, CURRENT_DATE)
           ON CONFLICT (share_id, price_date)
           DO UPDATE SET price = EXCLUDED.price`,
          [shareId, price]
        );

        processed++;
      }

      // 🔥 SOFT DELETE LOGIC (IMPORTANT PART)

      if (excelShareNames.length > 0) {
        await client.query(
          `UPDATE tbl_shares
           SET is_active = false
           WHERE LOWER(TRIM(shares_name)) NOT IN (${excelShareNames
            .map((_, i) => `$${i + 1}`)
            .join(',')})`,
          excelShareNames
        );
      }

      await client.query('COMMIT');
      fs.unlinkSync(req.file.path);

      res.json({
        message: 'Excel processed successfully',
        rowsProcessed: processed,
        rowsSkipped: skipped,
      });
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('UPLOAD EXCEL ERROR:', error.message);
      console.error(error.stack);
      res.status(500).json({ message: 'Failed to process Excel file' });

    } finally {
      client.release();
    }
  });
};

/* ===========================
   GRAPH API
=========================== */
export const getSharePriceGraph = async (req, res) => {
  try {
    const shareId = parseInt(req.params.share_id, 10);
    const { view = 'daily' } = req.query;

    if (isNaN(shareId)) {
      return res.status(400).json({ message: 'Invalid share_id' });
    }

    let query = '';

    if (view === 'daily') {
      query = `
        SELECT price_date, price
        FROM tbl_share_price_history
        WHERE share_id = $1
        ORDER BY price_date ASC
      `;
    } else if (view === 'weekly') {
      query = `
        SELECT
          DATE_TRUNC('week', price_date)::date AS price_date,
          ROUND(AVG(price), 2) AS price
        FROM tbl_share_price_history
        WHERE share_id = $1
        GROUP BY 1
        ORDER BY 1 ASC
      `;
    } else if (view === 'monthly') {
      query = `
        SELECT
          DATE_TRUNC('month', price_date)::date AS price_date,
          ROUND(AVG(price), 2) AS price
        FROM tbl_share_price_history
        WHERE share_id = $1
        GROUP BY 1
        ORDER BY 1 ASC
      `;
    } else {
      return res.status(400).json({ message: 'Invalid view type' });
    }

    const { rows } = await pool.query(query, [shareId]);

    res.json(rows);

  } catch (err) {
    console.error('GRAPH FILTER ERROR:', err);
    res.status(500).json({ message: 'Failed to fetch graph data' });
  }
};
/* ===========================
   OVERALL MARKET GRAPH
=========================== */
export const getOverallMarketGraph = async (req, res) => {
  try {
    const { view = "daily" } = req.query;

    let graphQuery = "";

    // =============================
    // GRAPH QUERY
    // =============================
    if (view === "daily") {
      graphQuery = `
        SELECT 
          price_date,
          ROUND(AVG(price), 2) AS market_price
        FROM tbl_share_price_history
        GROUP BY price_date
        ORDER BY price_date ASC
      `;
    }

    if (view === "weekly") {
      graphQuery = `
        SELECT 
          DATE_TRUNC('week', price_date)::date AS price_date,
          ROUND(AVG(price), 2) AS market_price
        FROM tbl_share_price_history
        GROUP BY 1
        ORDER BY 1 ASC
      `;
    }

    if (view === "monthly") {
      graphQuery = `
        SELECT 
          DATE_TRUNC('month', price_date)::date AS price_date,
          ROUND(AVG(price), 2) AS market_price
        FROM tbl_share_price_history
        GROUP BY 1
        ORDER BY 1 ASC
      `;
    }

    const graphResult = await pool.query(graphQuery);
    const graphData = graphResult.rows;

    // =============================
    // SUMMARY CALCULATIONS
    // =============================

    // Total Investors
    const totalInvestorsQuery = `
      SELECT COUNT(*) 
      FROM tbl_registeredusers 
      WHERE role = 'CUSTOMER'
    `;
    const totalInvestors = await pool.query(totalInvestorsQuery);

    // Total Companies (same as shares count in your DB)
    const totalCompaniesQuery = `
      SELECT COUNT(*) FROM tbl_shares
    `;
    const totalCompanies = await pool.query(totalCompaniesQuery);

    // Total Shares Listed (same as shares count)
    const totalSharesQuery = `
      SELECT COUNT(*) FROM tbl_shares
    `;
    const totalShares = await pool.query(totalSharesQuery);

    // ✅ Active Orders replaced with Pending Transactions
    const pendingTransactionsQuery = `
      SELECT COUNT(*) 
      FROM  tbl_unlisted_transactions 
      WHERE status = 'PENDING'
    `;
    const pendingTransactions = await pool.query(pendingTransactionsQuery);

    // =============================
    // MARKET GAIN CALCULATION
    // =============================
    let marketGainPercent = 0;

    if (graphData.length > 1) {
      const first = Number(graphData[0].market_price);
      const last = Number(graphData[graphData.length - 1].market_price);

      if (first > 0) {
        marketGainPercent = Number((((last - first) / first) * 100).toFixed(2));
      }
    }

    // =============================
    // RESPONSE
    // =============================
    return res.status(200).json({
      success: true,
      summary: {
        totalInvestors: Number(totalInvestors.rows[0].count),
        totalCompanies: Number(totalCompanies.rows[0].count),
        totalSharesListed: Number(totalShares.rows[0].count),

        // renamed field (recommended)
        pendingTransactions: Number(pendingTransactions.rows[0].count),

        marketGainPercent
      },
      graph: graphData
    });

  } catch (err) {
    console.error("OVERALL GRAPH ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch overall graph",
      error: err.message
    });
  }
};

export const getTopMoversPublic = async (req, res) => {
  try {
    const { type = 'gainers', limit = 5 } = req.query;

    if (!['gainers', 'losers'].includes(type)) {
      return res.status(400).json({ message: 'Invalid type' });
    }

    const query = `
      WITH ranked_prices AS (
        SELECT 
          s.id,
          s.shares_name,
          h.price,
          h.price_date,
          ROW_NUMBER() OVER (PARTITION BY s.id ORDER BY h.price_date DESC) AS rn
        FROM tbl_shares s
        JOIN tbl_share_price_history h ON s.id = h.share_id
      ),
      latest_prices AS (
        SELECT 
          r1.id,
          r1.shares_name,
          r1.price AS latest_price,
          r2.price AS previous_price
        FROM ranked_prices r1
        LEFT JOIN ranked_prices r2
          ON r1.id = r2.id AND r2.rn = 2
        WHERE r1.rn = 1
      )
      SELECT 
        id,
        shares_name,
        latest_price,
        ROUND(
          ((latest_price - previous_price) / NULLIF(previous_price,0)) * 100,
          2
        ) AS percentage_change
      FROM latest_prices
      WHERE previous_price IS NOT NULL
      ORDER BY percentage_change ${type === 'losers' ? 'ASC' : 'DESC'}
      LIMIT $1
    `;

    const { rows } = await pool.query(query, [limit]);

    res.json({
      success: true,
      type,
      data: rows,
    });
  } catch (err) {
    console.error('PUBLIC TOP MOVERS ERROR:', err);
    res.status(500).json({ message: 'Failed to fetch top movers' });
  }
};
