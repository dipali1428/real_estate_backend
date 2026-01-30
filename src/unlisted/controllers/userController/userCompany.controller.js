import pool from "../../../config/db.js";

// fetch all active companies
const userCompanies = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT * FROM unlisted_companies WHERE status='ACTIVE' ORDER BY id DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch companies" });
  }
};

export { userCompanies };
