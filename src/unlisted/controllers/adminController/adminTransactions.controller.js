import pool from "../../../config/db.js";

const getAllTransactions = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT 
        t.id,
        u.name AS user_name,
        c.name AS company_name,
        t.type AS transaction_type,
        t.quantity AS shares,
        s.price AS price,
        (t.quantity * s.price) AS total_amount,
        t.status,
        t.createdAt AS created_at
      FROM unlisted_transactions t
      JOIN unlisted_users u ON u.id = t.user_id
      JOIN unlisted_shares s ON s.id = t.share_id
      JOIN unlisted_companies c ON c.id = s.company_id
      ORDER BY t.createdAt DESC
    `);

    res.json(rows);
  } catch (err) {
    console.error("GET TRANSACTIONS ERROR:", err);
    res.status(500).json({ message: "Failed to fetch transactions" });
  }
};

export default getAllTransactions;
