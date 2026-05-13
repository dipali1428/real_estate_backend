import pool from "../../../../../../config/db.js";

export const getAdminFDPlans = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT *
            FROM fd_plans
            ORDER BY created_at DESC NULLS LAST, best_rate DESC
        `);

        res.status(200).json({
            message: "Admin FD plans fetched ✅",
            count: result.rows.length,
            data: result.rows
        });

    } catch (err) {
        console.error("ADMIN FETCH ERROR:", err);

        res.status(500).json({
            message: "Failed to fetch FD plans ❌",
            error: err.message
        });
    }
};