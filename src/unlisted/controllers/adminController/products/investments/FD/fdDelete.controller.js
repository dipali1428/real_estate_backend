import pool from "../../../../../../config/db.js";

export const deleteFDPlan = async (req, res) => {
    try {
        const { id } = req.params;

        if (!id) {
            return res.status(400).json({
                message: "FD Plan ID is required"
            });
        }

        const result = await pool.query(
            `DELETE FROM fd_plans WHERE id = $1 RETURNING *`,
            [id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                message: "FD Plan not found"
            });
        }

        res.status(200).json({
            message: "FD Plan deleted successfully ✅",
            deleted: result.rows[0]
        });

    } catch (err) {
        console.error("DELETE ERROR:", err);

        res.status(500).json({
            message: "Delete failed ❌",
            error: err.message
        });
    }
};