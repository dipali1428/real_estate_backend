import pool from '../../../../config/db.js';

// ✅ Get All Education Loans
export const getAllEducationLoans = async (req, res) => {
  try {
    const result = await pool.query(`SELECT * FROM tbl_education_loans ORDER BY created_at DESC`);
    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error('GET EDUCATION LOANS ERROR:', err);
    res.status(500).json({ success: false, message: 'Fetch failed ❌', error: err.message });
  }
};
