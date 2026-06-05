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

// ✅ Upload Pet Insurance Plans from CSV (supports Base64 JSON and multipart/form-data - No Multer)
export const uploadPetInsurance = async (req, res) => {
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

    // Create table if it doesn't exist
    await client.query(`
      CREATE TABLE IF NOT EXISTS tbl_pet_insurance (
          id SERIAL PRIMARY KEY,
          plan_name VARCHAR(255) UNIQUE NOT NULL,
          subtitle VARCHAR(255),
          description TEXT,
          premium VARCHAR(255),
          premium_period VARCHAR(50) DEFAULT '/per month',
          is_popular BOOLEAN DEFAULT false,
          features TEXT,
          status VARCHAR(50) DEFAULT 'ACTIVE',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    const insertQuery = `
      INSERT INTO tbl_pet_insurance (
        plan_name,
        subtitle,
        description,
        premium,
        premium_period,
        is_popular,
        features,
        status
      )
      VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8
      )
      ON CONFLICT (plan_name)
      DO UPDATE SET
        subtitle = EXCLUDED.subtitle,
        description = EXCLUDED.description,
        premium = EXCLUDED.premium,
        premium_period = EXCLUDED.premium_period,
        is_popular = EXCLUDED.is_popular,
        features = EXCLUDED.features,
        status = EXCLUDED.status,
        updated_at = NOW();
    `;

    const clean = (value) =>
      String(value || "")
        .replace(/\uFFFD/g, "")
        .trim();

    let processed = 0;
    for (const rawRow of records) {
      // Normalize row keys (strip BOM, trim, lowercase, remove spaces)
      const row = {};
      for (const key in rawRow) {
        const cleanKey = key.replace(/^[\u200B\u200C\u200D\u200E\u200F\uFEFF]/g, '').trim().toLowerCase().replace(/\s+/g, '');
        row[cleanKey] = rawRow[key];
      }
      
      console.log("Normalized CSV Row:", row);

      const values = [
        clean(row["planname"]),
        clean(row["subtitle"]) || null,
        clean(row["description"]) || null,
        clean(row["premium"]) || null,
        clean(row["premiumperiod"]) || '/per month',
        false, // by default off when file upload is done
        clean(row["features"]) || null,
        clean(row["status"]) === "INACTIVE" ? "INACTIVE" : "ACTIVE",
      ];

      if (!values[0]) continue;

      await client.query(insertQuery, values);
      processed++;
    }

    await client.query("COMMIT");

    return res.status(200).json({
      success: true,
      message: "Pet insurance plans uploaded successfully",
      processed,
    });
  } catch (error) {
    if (client) await client.query("ROLLBACK");

    console.error("Pet Insurance Upload Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  } finally {
    if (client) client.release();
  }
};

// ✅ Get All Pet Insurance Plans
export const getAllPetInsurance = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM tbl_pet_insurance ORDER BY created_at DESC`
    );
    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error("GET PET INSURANCE ERROR:", err);
    res
      .status(500)
      .json({ success: false, message: "Fetch failed ❌", error: err.message });
  }
};

// ✅ Update Pet Insurance Plan
export const updatePetInsurance = async (req, res) => {
  const { id } = req.params;
  const {
    plan_name,
    subtitle,
    description,
    premium,
    premium_period,
    is_popular,
    features,
    status,
  } = req.body;

  if (!id) {
    return res.status(400).json({ message: "ID is required ❌" });
  }

  try {
    const result = await pool.query(
      `UPDATE tbl_pet_insurance
       SET plan_name = $1,
           subtitle = $2,
           description = $3,
           premium = $4,
           premium_period = $5,
           is_popular = $6,
           features = $7,
           status = $8,
           updated_at = NOW()
       WHERE id = $9
       RETURNING *`,
      [
        plan_name?.trim() || null,
        subtitle?.trim() || null,
        description?.trim() || null,
        premium?.trim() || null,
        premium_period?.trim() || '/per month',
        is_popular === true || is_popular === "true" || is_popular === "TRUE",
        features?.trim() || null,
        status?.trim() || "ACTIVE",
        id,
      ]
    );

    if (result.rowCount === 0) {
      return res
        .status(404)
        .json({ message: "Pet Insurance plan not found ❌" });
    }

    return res.json({
      message: "Pet Insurance plan updated successfully ✅",
      data: result.rows[0],
    });
  } catch (err) {
    console.error("UPDATE ERROR:", err);
    return res
      .status(500)
      .json({ message: "Update failed ❌", error: err.message });
  }
};

// ✅ Delete Pet Insurance Plan
export const deletePetInsurance = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({ message: "ID is required" });
    }

    const result = await pool.query(
      `DELETE FROM tbl_pet_insurance WHERE id = $1 RETURNING *`,
      [id]
    );

    if (result.rowCount === 0) {
      return res
        .status(404)
        .json({ message: "Pet Insurance plan not found" });
    }

    res.status(200).json({
      message: "Pet Insurance plan deleted successfully ✅",
      deleted: result.rows[0],
    });
  } catch (err) {
    console.error("DELETE ERROR:", err);
    res
      .status(500)
      .json({ message: "Delete failed ❌", error: err.message });
  }
};
