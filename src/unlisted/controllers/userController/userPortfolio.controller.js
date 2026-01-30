import pool from "../../../config/db.js";

const userPortfolio = async (req, res) => {
  try {
    const userId = req.user.id;
    const { rows } = await pool.query(`
      SELECT s.id, c.company_name, s.shares_owned, s.avg_buy_price
      FROM unlisted_shares s
      JOIN unlisted_company c ON c.id = s.company_id
      WHERE s.owner_id=$1
    `, [userId]);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch portfolio" });
  }
};

export default userPortfolio;
