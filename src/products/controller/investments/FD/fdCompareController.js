import pool from "../../../../config/db.js";

export const compareFDPlans = async (req, res) => {
    try {
        const { banks, amount, tenure } = req.body;

        if (!banks || banks.length === 0) {
            return res.status(400).json({
                message: "Please select banks"
            });
        }

        let rateColumn = "";

        if (tenure === "short") rateColumn = "short_rate";
        else if (tenure === "medium") rateColumn = "medium_rate";
        else if (tenure === "long") rateColumn = "long_rate";
        else if (tenure === "five") rateColumn = "five_year_rate";
        else {
            return res.status(400).json({
                message: "Invalid tenure"
            });
        }

        const result = await pool.query(
            `
            SELECT 
                company_name,
                category,
                ${rateColumn} AS rate,
                special_offer
            FROM fd_plans
            WHERE company_name = ANY($1)
            ORDER BY ${rateColumn} DESC
            `,
            [banks]
        );

        const data = result.rows.map((row) => {
            const interest = (amount * row.rate) / 100;

            return {
                company_name: row.company_name,
                category: row.category,
                rate: row.rate,
                maturity_amount: amount + interest,
                estimated_interest: interest,
                special_offer: row.special_offer
            };
        });

        res.status(200).json({
            message: "Comparison fetched",
            data
        });

    } catch (err) {
        console.error(err);

        res.status(500).json({
            message: "Compare failed",
            error: err.message
        });
    }
};