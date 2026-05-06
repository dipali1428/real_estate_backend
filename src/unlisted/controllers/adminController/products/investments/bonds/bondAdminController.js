import db from "../../../../../../config/db.js";
import csv from "csv-parser";
import { Readable } from "stream";

// ✅ Helper to map DB row to Frontend Bond interface
const mapToFrontend = (row) => ({
    id: row.id,
    company: row.company,
    category: row.category,
    coupon: row.coupon ? `${row.coupon}%` : "0%",
    yield: row.yield_percentage ? `${row.yield_percentage}%` : "0%",
    minInvestment: row.min_investment ? `₹${parseFloat(row.min_investment).toLocaleString('en-IN')}` : "₹0",
    maturity: row.maturity_text || (row.maturity_date ? new Date(row.maturity_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, '-') : "N/A"),
    type: row.type,
    frequency: row.frequency,
    callDate: row.next_call_date ? new Date(row.next_call_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, '-') : null,
    rating: row.rating,
    isin: row.isin,
    featured: row.featured,
    created_at: row.created_at
});

// Utility to clean numbers like "₹1,00,000" or "7.5%"
const cleanNum = (val) => {
    if (val === null || val === undefined || val === "") return null;
    const cleaned = String(val).replace(/[₹,%\s]/g, "");
    if (!cleaned) return null;
    const num = parseFloat(cleaned);
    return isNaN(num) ? null : num;
};

// Utility to strictly check dates so Postgres doesn't crash on "N/A"
const cleanDate = (val) => {
    if (!val) return null;
    const strVal = String(val).trim();
    // If it's basically English text or symbols, reject as null
    if (strVal.toLowerCase() === "n/a" || strVal.toLowerCase().includes("ago") || 
        strVal.includes("%") || strVal.includes("-") && strVal.length < 5) return null;
    
    const d = new Date(strVal);
    if (!isNaN(d.valueOf())) return strVal;
    return null;
};

export const uploadBondsCSV = async (req, res) => {
    try {
        if (!req.file) {
            console.error("❌ No file attached to request");
            return res.status(400).json({ message: "No file uploaded" });
        }

        const results = [];
        const file = req.file;

        const result = await new Promise((resolve, reject) => {
            Readable.from(file.buffer)
                .pipe(csv())
                .on("data", (data) => results.push(data))
                .on("end", async () => {
                    try {
                        let count = 0;
                        for (let rawRow of results) {
                            // Normalize keys
                            const row = {};
                            Object.keys(rawRow).forEach(key => {
                                const normalizedKey = key.trim().toLowerCase().replace(/ /g, "_");
                                row[normalizedKey] = rawRow[key];
                            });

                            const companyName = row.company || row.name || "Unknown Bond";

                            const maturityStr = row.maturity_date || row.maturity || null;
                            const validMaturityDate = cleanDate(maturityStr);
                            const maturityTextFallback = !validMaturityDate ? maturityStr : (row.maturity_text || null);
                            
                            let rawIsin = row.isin ? String(row.isin).trim() : null;
                            if (!rawIsin) {
                                rawIsin = 'AUTO-' + companyName.substring(0, 10).toUpperCase().replace(/\s/g, '');
                            }
                            
                            await db.query(
                                `INSERT INTO tbl_bonds 
                (company, category, yield_percentage, coupon, min_investment, type, frequency, next_call_date, rating, created_at, maturity_date, maturity_text, isin, featured)
                VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
                ON CONFLICT (isin) DO UPDATE SET
                    company = EXCLUDED.company,
                    category = EXCLUDED.category,
                    yield_percentage = EXCLUDED.yield_percentage,
                    coupon = EXCLUDED.coupon,
                    min_investment = EXCLUDED.min_investment,
                    type = EXCLUDED.type,
                    frequency = EXCLUDED.frequency,
                    next_call_date = EXCLUDED.next_call_date,
                    rating = EXCLUDED.rating,
                    maturity_date = EXCLUDED.maturity_date,
                    maturity_text = EXCLUDED.maturity_text,
                    featured = EXCLUDED.featured`,
                                [
                                    companyName,
                                    row.category || "General",
                                    cleanNum(row.yield_percentage || row.yield),
                                    cleanNum(row.coupon),
                                    cleanNum(row.min_investment || row.mininvestment),
                                    row.type || row.bond_type || "Secured",
                                    row.frequency || row.payout_frequency || "Annual",
                                    cleanDate(row.next_call_date || row.call_date),
                                    row.rating || "NR",
                                    row.created_at ? (cleanDate(row.created_at) || new Date()) : new Date(),
                                    validMaturityDate,
                                    maturityTextFallback,
                                    rawIsin,
                                    String(row.featured).toLowerCase() === "true"
                                ]
                            );
                            count++;
                        }
                        resolve({ count });
                    } catch (error) {
                        reject(error);
                    }
                })
                .on("error", (err) => reject(err));
        });

        res.status(200).json({
            message: "Upload successful ✅",
            inserted: result.count,
        });

    } catch (error) {
        console.error("❌ Bond Upload Error:", error);
        res.status(500).json({
            message: "Upload failed ❌",
            error: error.message,
        });
    }
};

export const deleteBond = async (req, res) => {
    try {
        const { bond_id } = req.params;
        const result = await db.query("DELETE FROM tbl_bonds WHERE id = $1", [bond_id]);
        
        if (result.rowCount === 0) {
            return res.status(404).json({ message: "Bond not found ❌" });
        }

        res.status(200).json({ message: "Bond deleted successfully ✅" });

    } catch (error) {
        console.error("❌ Bond Delete Error:", error);
        res.status(500).json({ message: "Delete failed ❌", error: error.message });
    }
};

export const updateBond = async (req, res) => {
    try {
        const { bond_id } = req.params;
        const data = req.body;

        const company = data.company;
        const category = data.category;
        const yield_percentage = cleanNum(data.yield_percentage || data.yield);
        const coupon = cleanNum(data.coupon);
        const min_investment = cleanNum(data.min_investment || data.minInvestment);
        const type = data.type;
        const frequency = data.frequency;
        const rating = data.rating;
        const isin = data.isin;

        const result = await db.query(
            `UPDATE tbl_bonds SET 
            company = $1, category = $2, yield_percentage = $3, coupon = $4, 
            min_investment = $5, type = $6, frequency = $7, rating = $8, isin = $9
            WHERE id = $10`,
            [company, category, yield_percentage, coupon, min_investment, type, frequency, rating, isin, bond_id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ message: "Bond not found ❌" });
        }

        res.status(200).json({ message: "Bond updated successfully ✅" });

    } catch (error) {
        console.error("❌ Bond Update Error:", error);
        res.status(500).json({ message: "Update failed ❌", error: error.message });
    }
};