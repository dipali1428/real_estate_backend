import pool from "../config/db.js";

// 🔹 POST /api/cibil/check
export const checkCibilScore = async (req, res) => {
  try {
    const { fullName, email, mobile, pan, dob } = req.body;

    // 🔸 Validation
    if (!fullName || !email || !mobile || !pan || !dob)
      return res.status(400).json({ message: "All fields are required." });

    // 🔸 Check for existing recent request (optional)
    const existing = await pool.query(
      `SELECT * FROM tbl_cibil_requests 
       WHERE pan = $1 OR email = $2 OR mobile = $3 
       ORDER BY created_at DESC LIMIT 1`,
      [pan, email, mobile]
    );

    if (existing.rows.length > 0) {
      return res.status(400).json({
        message: "CIBIL check already requested recently for this user.",
      });
    }

    // 🔸 Insert record with score pending
    const insertQuery = `
      INSERT INTO tbl_cibil_requests 
      (full_name, email, mobile, pan, dob, cibil_score, status)
      VALUES ($1, $2, $3, $4, $5, NULL, 'SCORE_PENDING')
      RETURNING request_id, full_name, email, mobile, pan, dob, status, created_at;
    `;
    // await pool.query(
    //   `UPDATE tbl_cibil_requests
    //    SET cibil_score = $1, status = 'COMPLETED'
    //    WHERE request_id = $2`,
    //   [realCibilScore, requestId]
    // );

    const { rows } = await pool.query(insertQuery, [
      fullName,
      email,
      mobile,
      pan.toUpperCase(),
      dob,
    ]);

    const result = rows[0];

    return res.status(201).json({
      message:
        "CIBIL request submitted successfully. Score will be updated soon.",
      data: result,
    });
  } catch (err) {
    console.error("CIBIL Check Error:", err);
    return res.status(500).json({ message: "Internal server error." });
  }
};
