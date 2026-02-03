import pool from "../../../config/db.js";

/* ===========================
   GET ALL TRANSACTIONS
=========================== */
export const getAllTransactions = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT 
        t.id AS txn_id,
        u.name AS user,
        c.name AS asset,
        t.type AS transaction_type,
        t.quantity,
        s.price,
        (t.quantity * s.price) AS total_amount,
        t.status,
        t.createdat AS timestamp
      FROM unlisted_transactions t
      LEFT JOIN unlisted_users u ON u.id = t.user_id
      LEFT JOIN unlisted_shares s ON s.id = t.share_id
      LEFT JOIN unlisted_companies c ON c.id = s.company_id
      ORDER BY t.createdat DESC
    `);

    res.status(200).json(rows);
  } catch (err) {
    console.error("GET TRANSACTIONS ERROR:", err);
    res.status(500).json({ message: "Failed to fetch transactions" });
  }
};

/* ===========================
   GET PENDING TRANSACTIONS
=========================== */
export const getPendingTransactions = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT 
        t.id AS txn_id,
        u.name AS user,
        c.name AS asset,
        t.type AS transaction_type,
        t.quantity,
        s.price,
        (t.quantity * s.price) AS total_amount,
        t.status,
        t.createdat AS timestamp
      FROM unlisted_transactions t
      LEFT JOIN unlisted_users u ON u.id = t.user_id
      LEFT JOIN unlisted_shares s ON s.id = t.share_id
      LEFT JOIN unlisted_companies c ON c.id = s.company_id
      WHERE t.status = 'PENDING'
      ORDER BY t.createdat DESC
    `);

    res.status(200).json(rows);
  } catch (err) {
    console.error("GET PENDING TRANSACTIONS ERROR:", err);
    res.status(500).json({ message: "Failed to fetch pending transactions" });
  }
};

/* ===========================
   ADD NEW TRANSACTION
=========================== */
export const addTransaction = async (req, res) => {
  try {
    const { user_id, share_id, quantity, type } = req.body;

    if (!user_id || !share_id || !quantity || !type) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const { rows } = await pool.query(
      `INSERT INTO unlisted_transactions
      (user_id, share_id, quantity, type, status, createdat)
      VALUES ($1, $2, $3, $4, 'PENDING', NOW())
      RETURNING *`,
      [user_id, share_id, quantity, type]
    );

    res.status(201).json(rows[0]);
  } catch (err) {
    console.error("ADD TRANSACTION ERROR:", err);
    res.status(500).json({ message: "Failed to add transaction" });
  }
};

/* ===========================
   APPROVE TRANSACTION
=========================== */
export const approveTransaction = async (req, res) => {
  try {
    const { transaction_id } = req.body;

    if (!transaction_id) {
      return res.status(400).json({ message: "Missing transaction_id" });
    }

    const { rows } = await pool.query(
      `UPDATE unlisted_transactions
       SET status = 'APPROVED', updatedat = NOW()
       WHERE id = $1
       RETURNING *`,
      [transaction_id]
    );

    res.status(200).json(rows[0]);
  } catch (err) {
    console.error("APPROVE TRANSACTION ERROR:", err);
    res.status(500).json({ message: "Failed to approve transaction" });
  }
};

/* ===========================
   REJECT TRANSACTION
=========================== */
export const rejectTransaction = async (req, res) => {
  try {
    const { transaction_id } = req.body;

    if (!transaction_id) {
      return res.status(400).json({ message: "Missing transaction_id" });
    }

    const { rows } = await pool.query(
      `UPDATE unlisted_transactions
       SET status = 'REJECTED', updatedat = NOW()
       WHERE id = $1
       RETURNING *`,
      [transaction_id]
    );

    res.status(200).json(rows[0]);
  } catch (err) {
    console.error("REJECT TRANSACTION ERROR:", err);
    res.status(500).json({ message: "Failed to reject transaction" });
  }
};
