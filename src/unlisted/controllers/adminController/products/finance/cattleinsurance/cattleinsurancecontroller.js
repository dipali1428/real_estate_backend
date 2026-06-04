import pool from '../../../../../../config/db.js';
import csv from "csv-parser";
import { Readable } from 'stream';

// Utility helper to parse multipart/form-data CSV uploads without multer
const parseMultipartCSV = (req) => {
    return new Promise((resolve, reject) => {
        const contentType = req.headers['content-type'] || '';
        const boundaryMatch = contentType.match(/boundary=(.+)$/);
        if (!boundaryMatch) {
            return reject(new Error('No boundary found in Content-Type header'));
        }
        let boundary = boundaryMatch[1];
        if (boundary.startsWith('"') && boundary.endsWith('"')) {
            boundary = boundary.slice(1, -1);
        }

        let chunks = [];
        req.on('data', (chunk) => {
            chunks.push(chunk);
        });

        req.on('end', () => {
            try {
                const buffer = Buffer.concat(chunks);
                const boundaryBuffer = Buffer.from('--' + boundary);

                let lastIdx = 0;
                let idx = buffer.indexOf(boundaryBuffer);

                while (idx !== -1) {
                    const part = buffer.slice(lastIdx, idx);
                    if (part.length > 0) {
                        let headerEnd = part.indexOf(Buffer.from('\r\n\r\n'));
                        let headerLength = 4;
                        if (headerEnd === -1) {
                            headerEnd = part.indexOf(Buffer.from('\n\n'));
                            headerLength = 2;
                        }

                        if (headerEnd !== -1) {
                            const headerStr = part.slice(0, headerEnd).toString('utf-8');
                            if (headerStr.includes('filename=')) {
                                let fileData = part.slice(headerEnd + headerLength);
                                // Strip leading \r\n or \n if present in the data part
                                if (fileData.slice(0, 2).toString() === '\r\n') {
                                    fileData = fileData.slice(2);
                                } else if (fileData.slice(0, 1).toString() === '\n') {
                                    fileData = fileData.slice(1);
                                }
                                // Strip trailing \r\n or \n
                                if (fileData.slice(-2).toString() === '\r\n') {
                                    fileData = fileData.slice(0, -2);
                                } else if (fileData.slice(-1).toString() === '\n') {
                                    fileData = fileData.slice(0, -1);
                                }
                                return resolve(fileData);
                            }
                        }
                    }
                    lastIdx = idx + boundaryBuffer.length;
                    idx = buffer.indexOf(boundaryBuffer, lastIdx);
                }
                reject(new Error('No file part found in request'));
            } catch (err) {
                reject(err);
            }
        });

        req.on('error', (err) => reject(err));
    });
};

// ✅ Upload Cattle Insurance Plans from CSV (supports Base64 JSON and multipart/form-data - No Multer)
export const uploadCattleInsurance = async (req, res) => {
    let client;

    try {
        let fileBuffer;
        const contentType = req.headers['content-type'] || '';

        if (contentType.includes('application/json')) {
            const { fileName, base64Data } = req.body || {};
            if (!fileName || !base64Data) {
                return res.status(400).json({
                    success: false,
                    message: "No file uploaded or missing fields (fileName/base64Data) ❌",
                });
            }
            const base64Content = base64Data.includes(';base64,') ? base64Data.split(';base64,').pop() : base64Data;
            fileBuffer = Buffer.from(base64Content, 'base64');
        } else if (contentType.includes('multipart/form-data')) {
            try {
                fileBuffer = await parseMultipartCSV(req);
            } catch (parseErr) {
                return res.status(400).json({
                    success: false,
                    message: `Failed to parse form-data: ${parseErr.message} ❌`,
                });
            }
        } else {
            return res.status(400).json({
                success: false,
                message: "Unsupported Content-Type. Please use application/json or multipart/form-data. ❌",
            });
        }

        const records = [];

        await new Promise((resolve, reject) => {
            Readable.from(fileBuffer)
                .pipe(csv())
                .on("data", (row) => records.push(row))
                .on("end", resolve)
                .on("error", reject);
        });

        if (!records.length) {
            return res.status(400).json({
                success: false,
                message: "CSV is empty",
            });
        }

        client = await pool.connect();
        await client.query("BEGIN");

        const insertQuery = `
      INSERT INTO tbl_cattle_insurance (
        animal_type,
        badge,
        is_popular,
        max_cover,
        premium,
        covered,
        not_covered,
        status
      )
      VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8
      )
      ON CONFLICT (animal_type)
      DO UPDATE SET
        badge = EXCLUDED.badge,
        is_popular = EXCLUDED.is_popular,
        max_cover = EXCLUDED.max_cover,
        premium = EXCLUDED.premium,
        covered = EXCLUDED.covered,
        not_covered = EXCLUDED.not_covered,
        status = EXCLUDED.status,
        updated_at = NOW();
    `;

        const clean = (value) =>
            String(value || "")
                .replace(/\uFFFD/g, "")
                .trim();

        let processed = 0;
        for (const row of records) {
            console.log("CSV Row:", row);

            const values = [
                clean(row["Animal Type"]),
                clean(row["Badge"]) || null,
                clean(row["Is Popular"]).toLowerCase() === "true",
                clean(row["Max Cover"]) || null,
                clean(row["Premium"]) || null,
                clean(row["Covered"]) || null,
                clean(row["Not Covered"]) || null,
                clean(row["Status"]) === "INACTIVE" ? "INACTIVE" : "ACTIVE",
            ];

            if (!values[0]) continue;

            await client.query(insertQuery, values);
            processed++;
        }

        await client.query("COMMIT");

        return res.status(200).json({
            success: true,
            message: "Cattle insurance plans uploaded successfully",
            processed,
        });
    } catch (error) {
        if (client) await client.query("ROLLBACK");

        console.error("Cattle Insurance Upload Error:", error);

        return res.status(500).json({
            success: false,
            message: error.message,
        });
    } finally {
        if (client) client.release();
    }
};

// ✅ Get All Cattle Insurance Plans
export const getAllCattleInsurance = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT * FROM tbl_cattle_insurance ORDER BY created_at DESC`
        );
        res.json({ success: true, data: result.rows });
    } catch (err) {
        console.error("GET CATTLE INSURANCE ERROR:", err);
        res
            .status(500)
            .json({ success: false, message: "Fetch failed ❌", error: err.message });
    }
};

// ✅ Update Cattle Insurance Plan
export const updateCattleInsurance = async (req, res) => {
    const { id } = req.params;
    const {
        animal_type,
        badge,
        is_popular,
        max_cover,
        premium,
        covered,
        not_covered,
        status,
    } = req.body;

    if (!id) {
        return res.status(400).json({ message: "ID is required ❌" });
    }

    try {
        const result = await pool.query(
            `UPDATE tbl_cattle_insurance
       SET animal_type = $1,
           badge = $2,
           is_popular = $3,
           max_cover = $4,
           premium = $5,
           covered = $6,
           not_covered = $7,
           status = $8,
           updated_at = NOW()
       WHERE id = $9
       RETURNING *`,
            [
                animal_type?.trim() || null,
                badge?.trim() || null,
                is_popular === true || is_popular === "true" || is_popular === "TRUE",
                max_cover?.trim() || null,
                premium?.trim() || null,
                covered?.trim() || null,
                not_covered?.trim() || null,
                status?.trim() || "ACTIVE",
                id,
            ]
        );

        if (result.rowCount === 0) {
            return res
                .status(404)
                .json({ message: "Cattle Insurance plan not found ❌" });
        }

        return res.json({
            message: "Cattle Insurance plan updated successfully ✅",
            data: result.rows[0],
        });
    } catch (err) {
        console.error("UPDATE ERROR:", err);
        return res
            .status(500)
            .json({ message: "Update failed ❌", error: err.message });
    }
};

// ✅ Delete Cattle Insurance Plan
export const deleteCattleInsurance = async (req, res) => {
    try {
        const { id } = req.params;

        if (!id) {
            return res.status(400).json({ message: "ID is required" });
        }

        const result = await pool.query(
            `DELETE FROM tbl_cattle_insurance WHERE id = $1 RETURNING *`,
            [id]
        );

        if (result.rowCount === 0) {
            return res
                .status(404)
                .json({ message: "Cattle Insurance plan not found" });
        }

        res.status(200).json({
            message: "Cattle Insurance plan deleted successfully ✅",
            deleted: result.rows[0],
        });
    } catch (err) {
        console.error("DELETE ERROR:", err);
        res
            .status(500)
            .json({ message: "Delete failed ❌", error: err.message });
    }
};
