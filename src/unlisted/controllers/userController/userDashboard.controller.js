import pool from "../../../config/db.js";

const userDashboard = async (req, res) => {
  try {
    const userId = req.user.id;
    const { rows } = await pool.query(`
      SELECT u.name, u.email,
        (SELECT COUNT(*) FROM transactions t WHERE t.user_id=$1) AS total_transactions,
        (SELECT COALESCE(SUM(shares_owned*avg_buy_price),0) FROM unlisted_shares s WHERE s.owner_id=$1) AS portfolio_value
      FROM unlisted_users u
      WHERE u.id=$1
    `, [userId]);
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch user dashboard" });
  }
};

export default userDashboard;
