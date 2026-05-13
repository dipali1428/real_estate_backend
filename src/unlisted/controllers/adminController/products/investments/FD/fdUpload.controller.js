import csv from "csv-parser";
import pool from "../../../../../../config/db.js";
import { Readable } from "stream";

/* ===========================
   SAFE NUMBER CONVERTER
=========================== */
const num = (val) => {
    if (!val) return null;
    const cleaned = String(val).trim();
    if (cleaned === "") return null;

    const parsed = parseFloat(cleaned);
    return isNaN(parsed) ? null : parsed;
};

/* ===========================
   UPLOAD CONTROLLER
=========================== */
export const uploadFDPlans = async (req, res) => {
    try {
    
        if (!req.file || !req.file.buffer) {
          
            return res.status(400).json({
                message: "No file uploaded "
            });
        }

        const client = await pool.connect();

        let inserted = 0;
        let skipped = 0;

        await client.query("BEGIN");

        const stream = Readable.from(req.file.buffer).pipe(csv({
            mapHeaders: ({ header }) => {
                if (!header) return "";

                const h = header
                    .toString()
                    .trim()
                    .toLowerCase()
                    .replace(/^\ufeff/, "");

                if (h === "company" || h === "company name") return "company_name";
                if (h === "category") return "category";
                if (h.includes("1y")) return "one_year_rate";
                if (h.includes("2y")) return "two_year_rate";
                if (h.includes("3y")) return "three_year_rate";
                if (h.includes("5y")) return "five_year_rate";
                if (h.includes("best")) return "best_rate";
                if (h.includes("senior")) return "senior_citizen_rate";
                if (h.includes("special")) return "special_offer";

                return h.replace(/\s+/g, "_");
            }
        }));

        for await (const row of stream) {
            if (!row.company_name || !row.category) {
                skipped++;
                continue;
            }

            await client.query(
                `INSERT INTO fd_plans (
                    company_name,
                    category,
                    one_year_rate,
                    two_year_rate,
                    three_year_rate,
                    five_year_rate,
                    best_rate,
                    senior_citizen_rate,
                    special_offer
                )
                VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
                ON CONFLICT (company_name)
                DO UPDATE SET
                    category = EXCLUDED.category,
                    one_year_rate = EXCLUDED.one_year_rate,
                    two_year_rate = EXCLUDED.two_year_rate,
                    three_year_rate = EXCLUDED.three_year_rate,
                    five_year_rate = EXCLUDED.five_year_rate,
                    best_rate = EXCLUDED.best_rate,
                    senior_citizen_rate = EXCLUDED.senior_citizen_rate,
                    special_offer = EXCLUDED.special_offer,
                    updated_at = CURRENT_TIMESTAMP`,
                [
                    row.company_name.trim(),
                    row.category.trim(),
                    num(row.one_year_rate),
                    num(row.two_year_rate),
                    num(row.three_year_rate),
                    num(row.five_year_rate),
                    num(row.best_rate),
                    num(row.senior_citizen_rate),
                    row.special_offer?.trim() || null
                ]
            );

            inserted++;
        }

        await client.query("COMMIT");


        return res.status(200).json({
            message: "FD upload successful ✅",
            inserted,
            skipped
        });

    } catch (err) {
        console.error(" FD UPLOAD ERROR:", err);

        return res.status(500).json({
            message: "Upload failed ",
            error: err.message
        });
    }
};