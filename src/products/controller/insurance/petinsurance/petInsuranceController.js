import pool from '../../../../config/db.js';

// ✅ Get All Pet Insurance Plans (Public)
export const getAllPetInsurance = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM tbl_pet_insurance WHERE status = 'ACTIVE' ORDER BY created_at DESC`
    );
    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error('GET PET INSURANCE ERROR:', err);
    res.status(500).json({ success: false, message: 'Fetch failed ❌', error: err.message });
  }
};
