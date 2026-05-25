import pool from "../../../config/db.js";

// ================= CREATE ENQUIRY =================

export const createEnquiry = async (req, res) => {
  try {
    const {
      full_name,
      email,
      phone,
      city,
      message,
      product_type,
      product_name,
      product_id,
      source_page,
      user_id,
      platform = "WEB",
    } = req.body;

    // ================= VALIDATION =================

    if (
      !full_name ||
      !email ||
      !phone ||
      !city ||
      !product_type ||
      !product_name
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Full Name, Email, Phone, City, Product Type and Product Name are required.",
      });
    }

    // ================= INSERT QUERY =================

    const query = `
      INSERT INTO tbl_share_enquiries (
        full_name,
        email,
        phone,
        city,
        message,
        product_type,
        product_name,
        product_id,
        source_page,
        user_id,
        platform
      )
      VALUES (
        $1,$2,$3,$4,$5,
        $6,$7,$8,$9,$10,$11
      )
      RETURNING *;
    `;

    const values = [
      full_name,
      email,
      phone,
      city,
      message,
      product_type,
      product_name,
      product_id || null,
      source_page || null,
      user_id || null,
      platform,
    ];

    const result = await pool.query(query, values);

    return res.status(201).json({
      success: true,
      message: "Enquiry submitted successfully!",
      data: result.rows[0],
    });

  } catch (error) {
    console.error("CREATE ENQUIRY ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};