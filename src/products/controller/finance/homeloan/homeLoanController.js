import pool from '../../../../config/db.js';
//GET All Home Loan Plans
export const getAllHomeLoanPlans = async (req, res) => {
    try {
        const { rows } = await pool.query('SELECT * FROM tbl_home_loan_plans WHERE is_active = true ORDER BY bank_name ASC');
        res.json(rows);
    } catch (err) {
        console.error('GET HOME LOAN PLANS ERROR:', err);
        res.status(500).json({ success: false, message: 'Failed to fetch home loan plans' });
    }
};
