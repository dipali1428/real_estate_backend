import pool from "../../../config/db.js";

// ================= GET ALL ENQUIRIES =================

export const getAllEnquiries = async (req, res) => {
  try {

    const query = `
      SELECT 
        e.*,
        u.adv_id AS customer_adv_id
      FROM tbl_share_enquiries e
      LEFT JOIN tbl_registeredusers u
      ON e.user_id = u.id
      ORDER BY e.created_at DESC;
    `;

    const { rows } = await pool.query(query);

    return res.status(200).json({
      success: true,
      message: "Enquiries fetched successfully",
      data: rows,
    });

  } catch (error) {
    console.error("GET ENQUIRIES ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};