import pool from "../../../config/db.js";

const filterTransactions = async (req, res) => {
  try {
    const userId = req.user.id;
    const { status } = req.query; // filter by status if provided

    let query = `
      SELECT
        t.id,
        c.name AS company_name,
        t.quantity,
        s.price,
        t.quantity * s.price AS total_value,
        t.status,
        t.createdat
      FROM unlisted_transactions t
      JOIN unlisted_shares s ON t.share_id = s.id
      JOIN unlisted_companies c ON s.company_id = c.id
      WHERE t.user_id = $1
    `;

    const params = [userId];

    if (status) {
      query += " AND t.status = $2";
      params.push(status);
    }

    query += " ORDER BY t.createdat DESC";

    const { rows } = await pool.query(query, params);

    res.status(200).json({ success: true, data: rows });
  } catch (error) {
    console.error("User filter transactions error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch filtered transactions" });
  }
};

export default filterTransactions;
