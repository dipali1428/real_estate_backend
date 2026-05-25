import pool from '../../../../config/db.js';
// GET All Mortgage Loan Plans (Public/Active)
export const getAllMortgageLoanPlans = async (req, res) => {
    try {
        const { rows } = await pool.query('SELECT * FROM tbl_mortgage_loan_plans WHERE is_active = true ORDER BY bank_name ASC');
        res.json(rows);
    } catch (err) {
        console.error('GET MORTGAGE LOAN PLANS ERROR:', err);
        res.status(500).json({ success: false, message: 'Failed to fetch mortgage loan plans' });
    }
};
