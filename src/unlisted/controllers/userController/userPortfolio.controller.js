import pool from "../../../config/db.js";

const userPortfolio = async (req, res) => {
  try {
    const userId = req.user.id;

    const query = `
      SELECT
        s.id AS share_id,
        c.name AS company_name,
        SUM(t.quantity) AS total_quantity,
        s.price,
        SUM(t.quantity * s.price) AS invested_value
      FROM unlisted_transactions t
      JOIN unlisted_shares s ON t.share_id = s.id
      JOIN unlisted_companies c ON s.company_id = c.id
      WHERE t.user_id = $1 AND t.status = 'APPROVED'
      GROUP BY s.id, c.name, s.price
      ORDER BY invested_value DESC;
    `;

    const { rows } = await pool.query(query, [userId]);
    res.status(200).json({ success: true, data: rows });
  } catch (error) {
    console.error("User portfolio error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch portfolio" });
  }
};

export default userPortfolio;
