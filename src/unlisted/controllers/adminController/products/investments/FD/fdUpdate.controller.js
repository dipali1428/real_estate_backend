import pool from "../../../../../../config/db.js";

// Safely convert numbers
const num = (val) => {
    if (val === undefined || val === null || (typeof val === 'string' && val.trim() === "")) return null;
    const parsed = parseFloat(val);
    return isNaN(parsed) ? null : parsed;
};

export const updateFDPlan = async (req, res) => {
    const { id } = req.params;
    const {
        company_name,
        category,
        one_year_rate,
        two_year_rate,
        three_year_rate,
        five_year_rate,
        best_rate,
        senior_citizen_rate,
        special_offer
    } = req.body;

    if (!id) {
        return res.status(400).json({ message: "ID is required ❌" });
    }

    try {
        const result = await pool.query(
            `UPDATE fd_plans
             SET company_name = $1,
                 category = $2,
                 one_year_rate = $3,
                 two_year_rate = $4,
                 three_year_rate = $5,
                 five_year_rate = $6,
                 best_rate = $7,
                 senior_citizen_rate = $8,
                 special_offer = $9,
                 updated_at = NOW()
             WHERE id = $10
             RETURNING *`,
            [
                company_name?.trim(),
                category?.trim(),
                num(one_year_rate),
                num(two_year_rate),
                num(three_year_rate),
                num(five_year_rate),
                num(best_rate),
                num(senior_citizen_rate),
                special_offer?.trim() || null,
                id
            ]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ message: "FD Plan not found ❌" });
        }

        return res.json({
            message: "FD Plan updated successfully ✅",
            data: result.rows[0]
        });

    } catch (err) {
        console.error("FD UPDATE ERROR:", err);
        return res.status(500).json({
            message: "Update failed ❌",
            error: err.message
        });
    }
};
