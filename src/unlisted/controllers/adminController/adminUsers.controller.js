import pool from "../../../config/db.js";

const getAllUsers = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT 
        id,
        adv_id,
        name,
        email,
        role,
        date_joined,
        mobile
      FROM tbl_registeredusers
      WHERE role = 'CUSTOMER'
      ORDER BY date_joined DESC
    `);

    res.status(200).json({
      success: true,
      data: rows,
    });

  } catch (err) {
    console.error("Get All Users Error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to fetch users",
    });
  }
};

export default getAllUsers;
