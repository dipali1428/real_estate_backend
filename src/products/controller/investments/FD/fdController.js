import pool from "../../../../config/db.js";
/* =====================================
   GET : ALL FD PLANS
===================================== */
export const getAllPlans = async (req, res) => {
    try {
        const result = await pool.query(`
      SELECT *
      FROM fd_plans
      ORDER BY best_rate DESC
    `);

        res.status(200).json({
            message: "Plans fetched successfully",
            count: result.rows.length,
            data: result.rows
        });

    } catch (err) {
        console.error("FETCH ERROR:", err);

        res.status(500).json({
            message: "Failed to fetch plans",
            error: err.message
        });
    }
};

//    GET : FILTER BY CATEGORY
export const getPlansByCategory = async (req, res) => {
    try {
        const { name } = req.params;

        const result = await pool.query(`
        SELECT *
        FROM fd_plans
        WHERE category = $1
        ORDER BY best_rate DESC`,
            [name]
        );

        res.status(200).json({
            message: "Category plans fetched",
            count: result.rows.length,
            data: result.rows
        });

    } catch (err) {
        console.error("CATEGORY ERROR:", err);

        res.status(500).json({
            message: "Failed to fetch category plans",
            error: err.message
        });
    }
};

/* =====================================
   GET : SEARCH BY COMPANY NAME
===================================== */
export const searchFDPlans = async (req, res) => {
    try {
        const { name } = req.params;

        const result = await pool.query(`
      SELECT *
      FROM fd_plans
      WHERE company_name ILIKE $1
      ORDER BY best_rate DESC
      `,
            [`%${name}%`]
        );

        res.status(200).json({
            message: "Search result fetched",
            count: result.rows.length,
            data: result.rows
        });

    } catch (err) {
        console.error("SEARCH ERROR:", err);

        res.status(500).json({
            message: "Search failed",
            error: err.message
        });
    }
};