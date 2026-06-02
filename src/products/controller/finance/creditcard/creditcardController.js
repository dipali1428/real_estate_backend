import pool from '../../../../config/db.js';

// GET All Credit Cards
export const getAllCreditCards = async (req, res) => {
    try {
        const { rows } = await pool.query("SELECT * FROM tbl_credit_cards WHERE status = 'ACTIVE' ORDER BY bank_name ASC");
        res.json(rows);
    } catch (err) {
        console.error('GET CREDIT CARDS ERROR:', err);
        res.status(500).json({ success: false, message: 'Failed to fetch credit cards' });
    }
};
