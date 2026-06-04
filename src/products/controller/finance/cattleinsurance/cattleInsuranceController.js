import pool from '../../../../config/db.js';

// ✅ Get All Cattle Insurance Plans (Public)
export const getAllCattleInsurance = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM tbl_cattle_insurance WHERE status = 'ACTIVE' ORDER BY created_at DESC`
    );
    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error('GET CATTLE INSURANCE ERROR:', err);
    res.status(500).json({ success: false, message: 'Fetch failed ❌', error: err.message });
  }
};
