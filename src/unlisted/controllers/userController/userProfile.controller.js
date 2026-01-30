import pool from "../../../config/db.js";

export const userProfile = async (req, res) => {
  try {
    const userId = req.user.id;

    const { rows } = await pool.query(
      `SELECT id, name, email FROM unlisted_users WHERE id=$1`,
      [userId]
    );

    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: "Profile error" });
  }
};
