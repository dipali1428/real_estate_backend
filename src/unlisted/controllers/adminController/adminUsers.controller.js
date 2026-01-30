import pool from "../../../config/db.js";

const getAllUsers = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT id, name, email, role, createdat
      FROM unlisted_users
      WHERE role='UNLISTED_USER'
      ORDER BY createdat DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch users" });
  }
};

export default getAllUsers;
