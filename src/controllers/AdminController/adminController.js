import pool from "../../config/db.js";

export const getDSAList = async (req, res) => {
  try {
    const query = `
      SELECT 
        id,
        adv_id,
        name,
        email,
        mobile,
        pan,
        city,
        head,
        category,
        role,
        date_joined,
        updated_at
      FROM tbl_registeredusers
      WHERE role = 'DSA'
      ORDER BY id ASC;
    `;

    const { rows } = await pool.query(query);

    return res.status(200).json({
      success: true,
      count: rows.length,
      dsalist: rows,
    });
  } catch (err) {
    console.error("Error fetching DSA list:", err);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};
