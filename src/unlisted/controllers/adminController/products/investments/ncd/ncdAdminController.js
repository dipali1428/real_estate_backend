import db from "../../../../../../config/db.js";
import csv from "csv-parser";
import { Readable } from "stream";

// Utility to clean numbers like "₹1,00,000" or "7.5%"
const cleanNum = (val) => {
    if (val === null || val === undefined || val === "") return null;
    const cleaned = String(val).replace(/[₹,%\s]/g, "");
    if (!cleaned) return null;
    const num = parseFloat(cleaned);
    return isNaN(num) ? null : num;
};

// Utility to strictly check dates
const cleanDate = (val) => {
    if (!val) return null;
    const strVal = String(val).trim();
    if (strVal.toLowerCase() === "n/a") return null;
    
    const d = new Date(strVal);
    if (!isNaN(d.valueOf())) return strVal;
    return null;
};

export const uploadNCDsCSV = async (req, res) => {
    try {
        if (!req.file) {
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
                            // Normalize keys to handle both camelCase and snake_case
                            const row = {};
                            Object.keys(rawRow).forEach(key => {
                                const k = key.trim();
                                // Basic normalization
                                const normalized = k.toLowerCase().replace(/ /g, "_");
                                row[normalized] = rawRow[key];
                                
                                // Explicit mapping for common camelCase CSV headers
                                if (k === 'ratingAgency') row.rating_agency = rawRow[key];
                                if (k === 'minInvest' || k === 'minInvestment') row.min_invest = rawRow[key];
                                if (k === 'openDate') row.open_date = rawRow[key];
                                if (k === 'closeDate') row.close_date = rawRow[key];
                                if (k === 'securityType') row.security_type = rawRow[key];
                                if (k === 'faceValue') row.face_value = rawRow[key];
                                if (k === 'allocationRatio') row.allocation_ratio = rawRow[key];
                                if (k === 'creditRatingDetails') row.credit_rating_details = rawRow[key];
                            });

                            const issuer = row.issuer || "Unknown Issuer";
                            const isin = row.isin ? String(row.isin).trim() : 'AUTO-' + issuer.substring(0, 10).toUpperCase().replace(/\s/g, '');
                            
                            let highlights = row.highlights || "";
                            if (typeof highlights !== 'string') {
                                highlights = JSON.stringify(highlights);
                            }

                            await db.query(
                                `INSERT INTO tbl_ncds 
                (issuer, title, rating, rating_agency, interest, tenure, min_invest, status, payout, open_date, close_date, frequency, security_type, face_value, isin, allocation_ratio, credit_rating_details, highlights)
                VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
                ON CONFLICT (isin) DO UPDATE SET
                    issuer = EXCLUDED.issuer,
                    title = EXCLUDED.title,
                    rating = EXCLUDED.rating,
                    rating_agency = EXCLUDED.rating_agency,
                    interest = EXCLUDED.interest,
                    tenure = EXCLUDED.tenure,
                    min_invest = EXCLUDED.min_invest,
                    status = EXCLUDED.status,
                    payout = EXCLUDED.payout,
                    open_date = EXCLUDED.open_date,
                    close_date = EXCLUDED.close_date,
                    frequency = EXCLUDED.frequency,
                    security_type = EXCLUDED.security_type,
                    face_value = EXCLUDED.face_value,
                    allocation_ratio = EXCLUDED.allocation_ratio,
                    credit_rating_details = EXCLUDED.credit_rating_details,
                    highlights = EXCLUDED.highlights`,
                                [
                                    issuer,
                                    row.title || null,
                                    row.rating || null,
                                    row.rating_agency || row.ratingagency || row.agency || null,
                                    row.interest || row.yield || null,
                                    row.tenure || null,
                                    row.min_invest || row.mininvest || row.mininvestment || null,
                                    row.status || "Open",
                                    row.payout || null,
                                    row.open_date || row.opendate || null,
                                    row.close_date || row.closedate || null,
                                    row.frequency || null,
                                    row.security_type || row.securitytype || "Secured",
                                    row.face_value || row.facevalue || null,
                                    isin,
                                    row.allocation_ratio || row.allocationratio || null,
                                    row.credit_rating_details || row.creditratingdetails || null,
                                    highlights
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
            message: "NCD Upload successful ✅",
            inserted: result.count,
        });

    } catch (error) {
        console.error("❌ NCD Upload Error:", error);
        res.status(500).json({
            message: "Upload failed ❌",
            error: error.message,
        });
    }
};

export const deleteNCD = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await db.query("DELETE FROM tbl_ncds WHERE id = $1", [id]);
        
        if (result.rowCount === 0) {
            return res.status(404).json({ message: "NCD not found ❌" });
        }

        res.status(200).json({ message: "NCD deleted successfully ✅" });

    } catch (error) {
        console.error("❌ NCD Delete Error:", error);
        res.status(500).json({ message: "Delete failed ❌", error: error.message });
    }
};

export const updateNCD = async (req, res) => {
    try {
        const { id } = req.params;
        const data = req.body;

        const result = await db.query(
            `UPDATE tbl_ncds SET 
            issuer = $1, title = $2, rating = $3, rating_agency = $4, interest = $5, 
            tenure = $6, min_invest = $7, status = $8, payout = $9, open_date = $10,
            close_date = $11, frequency = $12, security_type = $13, face_value = $14,
            isin = $15, allocation_ratio = $16, credit_rating_details = $17, highlights = $18
            WHERE id = $19`,
            [
                data.issuer, data.title, data.rating, data.rating_agency, data.interest,
                data.tenure, data.min_invest, data.status, data.payout, data.open_date,
                data.close_date, data.frequency, data.security_type, data.face_value,
                data.isin, data.allocation_ratio, data.credit_rating_details, 
                Array.isArray(data.highlights) ? JSON.stringify(data.highlights) : data.highlights,
                id
            ]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ message: "NCD not found ❌" });
        }

        res.status(200).json({ message: "NCD updated successfully ✅" });

    } catch (error) {
        console.error("❌ NCD Update Error:", error);
        res.status(500).json({ message: "Update failed ❌", error: error.message });
    }
};
