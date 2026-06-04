import pool from '../../../../../../config/db.js';
// import xlsx from 'xlsx';
// import path from 'path';
import csv from "csv-parser";
import fs from 'fs';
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

function safeNumeric(val) {
  if (val == null || val === '') return null;
  if (typeof val === 'number') return val;
  const str = val.toString().trim().replace(/,/g, '');
  const num = parseFloat(str);
  return isNaN(num) ? null : num;
}

function getVal(row, ...keys) {
  for (const key of keys) {
    const normalize = (str) => str.toLowerCase().replace(/[^a-z0-9]/g, '');
    const normalizedKey = normalize(key);

    for (const rowKey of Object.keys(row)) {
      if (normalize(rowKey) === normalizedKey) {
        if (row[rowKey] !== undefined && row[rowKey] !== '') return row[rowKey];
      }
    }
  }
  return null;
}

// ✅ Upload Education Loans from CSV/XLSX (No Multer, using fs and base64)
// export const uploadEducationLoans = async (req, res) => {
//   try {
//     const { fileName, base64Data } = req.body;
//     if (!fileName || !base64Data) {
//       return res.status(400).json({ success: false, message: 'No file uploaded ❌' });
//     }

//     const ext = path.extname(fileName).toLowerCase();

//     // Extract base64 content
//     const base64Content = base64Data.includes(';base64,') ? base64Data.split(';base64,').pop() : base64Data;
//     const fileBuffer = Buffer.from(base64Content, 'base64');

//     // File is processed directly from memory (fileBuffer)

//     let rows = [];

//     if (ext === '.csv') {
//       const data = fileBuffer.toString('utf-8');
//       const workbook = xlsx.read(data, { type: 'string' });
//       rows = xlsx.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);
//     } else {
//       const workbook = xlsx.read(fileBuffer, { type: 'buffer' });
//       rows = xlsx.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);
//     }

//     if (!rows.length) {
//       return res.status(400).json({ success: false, message: 'Empty file ❌' });
//     }

//     const cleanData = [];

//     for (const r of rows) {
//       const loan_type = getVal(r, 'loan type', 'loantype', 'type')?.toString().trim();
//       if (!loan_type) continue;

//       const rawStatus = getVal(r, 'status')?.toString().toUpperCase().trim();
//       const finalStatus = rawStatus === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE';

//       // Parse is_popular boolean
//       const rawPopular = getVal(r, 'is popular', 'ispopular', 'popular');
//       const isPopular = rawPopular === true || rawPopular?.toString().toUpperCase() === 'TRUE';

//       cleanData.push([
//         loan_type,
//         getVal(r, 'badge') || null,
//         isPopular,
//         getVal(r, 'max amount', 'max_amount', 'maxamount') || null,
//         getVal(r, 'interest rate', 'interest_rate', 'interestrate') || null,
//         getVal(r, 'tenure') || null,
//         getVal(r, 'features') || null,
//         finalStatus
//       ]);
//     }

//     if (!cleanData.length) {
//       return res.status(400).json({ success: false, message: 'No valid data found in file ❌' });
//     }

//     const client = await pool.connect();
//     try {
//       await client.query('BEGIN');

//       // Check existing loan types to prevent duplicates
//       const existingRes = await client.query('SELECT loan_type FROM tbl_education_loans');
//       const existingTypes = new Set(existingRes.rows.map(r => r.loan_type.toLowerCase().trim()));

//       // Filter out duplicates
//       const newData = cleanData.filter(row => {
//         const type = row[0].toLowerCase().trim();
//         return !existingTypes.has(type);
//       });

//       if (!newData.length) {
//         await client.query('ROLLBACK');
//         return res.json({ success: true, message: 'All uploaded plans already exist! No new plans were added.', inserted: 0 });
//       }

//       const BATCH_SIZE = 50;
//       const COLS_PER_ROW = 8;

//       for (let i = 0; i < newData.length; i += BATCH_SIZE) {
//         const batch = newData.slice(i, i + BATCH_SIZE);

//         const values = batch.map((_, j) => {
//           const base = j * 8;
//           return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6}, $${base + 7}, $${base + 8}, NOW(), NOW())`;
//         }).join(', ');

//         await client.query(
//            `INSERT INTO tbl_education_loans (
//              loan_type, badge, is_popular, max_amount, interest_rate, tenure, features, status,
//              created_at, updated_at
//            )
//            VALUES ${values}`,
//           batch.flat()
//         );
//       }

//       await client.query('COMMIT');
//       return res.json({ success: true, inserted: newData.length });
//     } catch (error) {
//       await client.query('ROLLBACK');
//       console.error('EDUCATION LOAN UPLOAD ERROR:', error);
//       return res.status(500).json({ success: false, message: error.message });
//     } finally {
export const uploadEducationLoans = async (req, res) => {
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
      INSERT INTO tbl_education_loans (
        loan_type,
        badge,
        is_popular,
        max_amount,
        interest_rate,
        tenure,
        features,
        status
      )
      VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8
      )
      ON CONFLICT (loan_type)
      DO UPDATE SET
        badge = EXCLUDED.badge,
        is_popular = EXCLUDED.is_popular,
        max_amount = EXCLUDED.max_amount,
        interest_rate = EXCLUDED.interest_rate,
        tenure = EXCLUDED.tenure,
        features = EXCLUDED.features,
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
        clean(row["Loan Type"]),
        clean(row["Badge"]) || clean(row["Badge\uFFFD"]) || null,
        clean(row["Is Popular"]).toLowerCase() === "true",
        clean(row["Max Amount"]) || null,
        clean(row["Interest Rate"]) || null,
        clean(row["Tenure"]) || clean(row["Tenure\uFFFD"]) || null,
        clean(row["Features"]) || clean(row["Features\uFFFD"]) || null,
        clean(row["Status"]) === "INACTIVE"
          ? "INACTIVE"
          : "ACTIVE",
      ];

      if (!values[0]) continue;

      await client.query(insertQuery, values);
      processed++;
    }

    await client.query("COMMIT");

    return res.status(200).json({
      success: true,
      message: "Education loans uploaded successfully",
      processed,
    });
  } catch (error) {
    if (client) await client.query("ROLLBACK");

    console.error("Education Loan Upload Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  } finally {
    if (client) client.release();
  }
};

// ✅ Get All Education Loans
export const getAllEducationLoans = async (req, res) => {
  try {
    const result = await pool.query(`SELECT * FROM tbl_education_loans ORDER BY created_at DESC`);
    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error('GET EDUCATION LOANS ERROR:', err);
    res.status(500).json({ success: false, message: 'Fetch failed ❌', error: err.message });
  }
};

// ✅ Update Education Loan
export const updateEducationLoan = async (req, res) => {
  const { id } = req.params;
  const { loan_type, badge, is_popular, max_amount, interest_rate, tenure, features, status } = req.body;

  if (!id) {
    return res.status(400).json({ message: 'ID is required ❌' });
  }

  try {
    const result = await pool.query(
      `UPDATE tbl_education_loans
       SET loan_type = $1,
           badge = $2,
           is_popular = $3,
           max_amount = $4,
           interest_rate = $5,
           tenure = $6,
           features = $7,
           status = $8,
           updated_at = NOW()
       WHERE id = $9
       RETURNING *`,
      [
        loan_type?.trim() || null,
        badge?.trim() || null,
        is_popular === true || is_popular === 'true' || is_popular === 'TRUE',
        max_amount?.trim() || null,
        interest_rate?.trim() || null,
        tenure?.trim() || null,
        features?.trim() || null,
        status?.trim() || 'ACTIVE',
        id,
      ]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Education Loan not found ❌' });
    }

    return res.json({ message: 'Education Loan updated successfully ✅', data: result.rows[0] });
  } catch (err) {
    console.error('UPDATE ERROR:', err);
    return res.status(500).json({ message: 'Update failed ❌', error: err.message });
  }
};

// ✅ Delete Education Loan
export const deleteEducationLoan = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({ message: 'ID is required' });
    }

    const result = await pool.query(
      `DELETE FROM tbl_education_loans WHERE id = $1 RETURNING *`,
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Education Loan not found' });
    }

    res.status(200).json({ message: 'Education Loan deleted successfully ✅', deleted: result.rows[0] });
  } catch (err) {
    console.error('DELETE ERROR:', err);
    res.status(500).json({ message: 'Delete failed ❌', error: err.message });
  }
};
