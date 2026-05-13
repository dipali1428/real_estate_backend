
import pool from '../../../../config/db.js';

// Get all properties - for frontend
export const getAllProperties = async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM tbl_real_estate_investments ORDER BY created_at DESC'
        );
        res.json({
            success: true,
            data: result.rows,
            count: result.rows.length
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
};

// Get single property by ID - for property detail view
export const getPropertyById = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(
            'SELECT * FROM tbl_real_estate_investments WHERE id = $1',
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Property not found'
            });
        }

        res.json({ success: true, data: result.rows[0] });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
};