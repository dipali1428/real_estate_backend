import pool from "../../../config/db.js";

export const getUserPortfolio = async (req, res) => {
  try {
    const query = `
      SELECT
        c.name AS company_name,
        s.quantity,
        s.price,
        (s.quantity * s.price) AS total_value,
        s.min_lot_size,
        s.min_investment,
        s.depository
      FROM unlisted_shares s
      JOIN unlisted_companies c ON c.id = s.company_id
    `;

    const { rows } = await pool.query(query);
    res.json(rows);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};
