import pool from "../../config/db.js";

// Get portfolio of a specific user
export const getUserPortfolio = async (req, res) => {
  try {
    const { user_id } = req.query;
    if (!user_id) return res.status(400).json({ message: "User ID required" });

    const { rows } = await pool.query(
      `SELECT
          c.company_name,
          s.shares_owned,
          s.avg_buy_price,
          c.price_per_share AS current_price,
          (s.shares_owned * s.avg_buy_price) AS invested_amount,
          (s.shares_owned * c.price_per_share) AS current_value
       FROM unlisted_shares s
       JOIN unlisted_company c ON c.id = s.company_id
       WHERE s.user_id = $1`,
      [user_id]
    );

    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch user portfolio" });
  }
};
