import pool from "../../../config/db.js";
import multer from "multer";
import csv from "csv-parser";
import fs from "fs";
import path from "path";
import xlsx from "xlsx";

/* ===========================
   GET ALL SHARES
=========================== */
export const getAllShares = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT s.id AS share_id,
             c.name AS company_name,
             c.logo_url,
             s.price,
             s.quantity,
             s.min_lot_size,
             s.min_investment,
             s.depository,
             s.createdat,
             s.updatedat
      FROM unlisted_shares s
      JOIN unlisted_companies c ON c.id = s.company_id
      ORDER BY s.updatedat DESC
    `);

    console.log(rows);
    res.json(rows);
  } catch (err) {
    console.error("GET SHARES ERROR:", err);
    res.status(500).json({ message: "Failed to fetch shares" });
  }
};

/* ===========================
   ADD SHARE
=========================== */
export const addShare = async (req, res) => {
  try {
    const {
      company_id,
      price,
      quantity,
      min_lot_size,
      min_investment,
      depository,
    } = req.body;

    if (!company_id || !price) {
      return res
        .status(400)
        .json({ message: "company_id and price are required" });
    }

    const { rows } = await pool.query(
      `INSERT INTO unlisted_shares
        (company_id, price, quantity, min_lot_size, min_investment, depository, createdat, updatedat)
       VALUES ($1,$2,$3,$4,$5,$6,NOW(),NOW())
       ON CONFLICT (company_id)
       DO UPDATE SET
         price = EXCLUDED.price,
         quantity = EXCLUDED.quantity,
         min_lot_size = EXCLUDED.min_lot_size,
         min_investment = EXCLUDED.min_investment,
         depository = EXCLUDED.depository,
         updatedat = NOW()
       RETURNING *`,
      [
        company_id,
        price,
        quantity || 0,
        min_lot_size || 0,
        min_investment || price * (min_lot_size || 0),
        depository,
      ]
    );

    res.status(201).json({
      message: "Share added successfully",
      share: rows[0],
    });
  } catch (err) {
    console.error("ADD SHARE ERROR:", err);
    res.status(500).json({ message: "Failed to add share" });
  }
};

/* ===========================
   UPDATE SHARE
=========================== */

// bulk import
export const updateShare = async (req, res) => {
  try {
    const {
      share_id,
      price,
      quantity,
      min_lot_size,
      min_investment,
      depository,
    } = req.body;

    if (!share_id)
      return res.status(400).json({ message: "Share ID is required" });

    const { rows } = await pool.query(
      `UPDATE unlisted_shares
       SET price = COALESCE($1, price),
           quantity = COALESCE($2, quantity),
           min_lot_size = COALESCE($3, min_lot_size),
           min_investment = COALESCE($4, min_investment),
           depository = COALESCE($5, depository),
           updatedat = NOW()
       WHERE id = $6
       RETURNING *`,
      [
        price,
        quantity,
        min_lot_size,
        min_investment,
        depository,
        share_id,
      ]
    );

    if (!rows.length)
      return res.status(404).json({ message: "Share not found" });

    res.json({
      message: "Share updated successfully",
      share: rows[0],
    });
  } catch (err) {
    console.error("UPDATE SHARE ERROR:", err);
    res.status(500).json({ message: "Failed to update share" });
  }
};

/* ===========================
   DELETE SHARE
=========================== */
export const deleteShare = async (req, res) => {
  try {
    const { share_id } = req.body;

    if (!share_id)
      return res.status(400).json({ message: "Share ID is required" });

    const { rowCount } = await pool.query(
      "DELETE FROM unlisted_shares WHERE id = $1",
      [share_id]
    );

    if (!rowCount)
      return res.status(404).json({ message: "Share not found" });

    res.json({ message: "Share deleted successfully" });
  } catch (err) {
    console.error("DELETE SHARE ERROR:", err);
    res.status(500).json({ message: "Failed to delete share" });
  }
};

/* ===========================
   FILE UPLOAD CONFIG (CSV + EXCEL)
=========================== */
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) =>
    cb(null, Date.now() + path.extname(file.originalname)),
});

const uploadFile = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowedExt = [".csv", ".xls", ".xlsx"];
    const allowedMime = [
      "text/csv",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ];

    const ext = path.extname(file.originalname).toLowerCase();

    if (allowedExt.includes(ext) && allowedMime.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only CSV, XLS, XLSX files are allowed"));
    }
  },
}).single("file");

/* ===========================
   HELPERS
=========================== */
const decodeHtml = (text = "") =>
  text.replace(/&amp;/g, "&").trim();

/* ===========================
   NORMALIZE ROW (CSV + EXCEL + PDF-EXCEL)
=========================== */
const normalizeRow = (row) => {
  return {
    company_name: (
      row["Shares Name"] ||
      row["shares name"] ||
      row.company_name ||
      row["Company Name"] ||
      ""
    ).toString().trim(),

    logo_url:
      row["logo url"] ||
      row["Logo URL"] ||
      row.logo_url ||
      null,

    price: Number(row["Price"] || row.price || 0),

    quantity: 0,

    min_lot_size: Number(
      row["Minimum Lot Size"] || row.min_lot_size || 0
    ),

    min_investment:
      Number(row["Price"] || row.price || 0) *
      Number(row["Minimum Lot Size"] || row.min_lot_size || 0),

    depository:
      String(
        row["Depository Applicable"] || row.depository || ""
      )
        .trim()
        .toUpperCase() === "YES"
        ? "YES"
        : "NO",
  };
};


// bulk import
/* ===========================
   BULK INSERT SHARES FROM FILE (Excel/CSV)
=========================== */
export const uploadSharesBulkInsert = async (req, res) => {
  // Use existing file upload middleware
  uploadFile(req, res, async (err) => {
    if (err) return res.status(400).json({ message: err.message });
    if (!req.file)
      return res.status(400).json({ message: "File is required" });

    const ext = path.extname(req.file.originalname).toLowerCase();
    const rows = [];
    const processingErrors = [];
    const successfulInserts = [];

    // Process each row and insert into database
    const processRows = async () => {
      const client = await pool.connect();
      
      try {
        await client.query('BEGIN');
        
        for (const [index, rawRow] of rows.entries()) {
          try {
            // Normalize row data
            const normalizedRow = {
              company_name: (
                rawRow["Shares Name"] ||
                rawRow["shares name"] ||
                rawRow["Company Name"] ||
                rawRow.company_name ||
                ""
              ).toString().trim(),
              
              price: Number(rawRow["Price"] || rawRow.price || 0),
              
              min_lot_size: Number(
                rawRow["Minimum Lot Size"] ||
                rawRow["Min Lot Size"] ||
                rawRow.min_lot_size ||
                0
              ),
              
              depository_applicable: 
                String(
                  rawRow["Depository Applicable"] ||
                  rawRow.depository_applicable ||
                  ""
                )
                .trim()
                .toUpperCase() === "YES",
                
              logo_url: 
                rawRow["Logo URL"] ||
                rawRow["logo url"] ||
                rawRow.logo_url ||
                null
            };

            // Validate required fields
            if (!normalizedRow.company_name) {
              processingErrors.push({
                row: index + 1,
                error: "Missing company name",
                data: rawRow
              });
              continue;
            }

            if (normalizedRow.price <= 0) {
              processingErrors.push({
                row: index + 1,
                error: "Invalid price (must be > 0)",
                data: rawRow
              });
              continue;
            }

            if (normalizedRow.min_lot_size <= 0) {
              processingErrors.push({
                row: index + 1,
                error: "Invalid minimum lot size (must be > 0)",
                data: rawRow
              });
              continue;
            }

            // Calculate derived values
            const min_investment = normalizedRow.price * normalizedRow.min_lot_size;
            
            // Get or create company
            let company_id;
            
            // First, try to find existing company
            const companyResult = await client.query(
              `SELECT id FROM unlisted_companies 
               WHERE name ILIKE $1 
               LIMIT 1`,
              [normalizedRow.company_name]
            );

            if (companyResult.rows.length > 0) {
              company_id = companyResult.rows[0].id;
              
              // Update logo if provided and different
              if (normalizedRow.logo_url) {
                await client.query(
                  `UPDATE unlisted_companies 
                   SET logo_url = $1 
                   WHERE id = $2 
                   AND (logo_url IS NULL OR logo_url != $1)`,
                  [normalizedRow.logo_url, company_id]
                );
              }
            } else {
              // Create new company
              const newCompanyResult = await client.query(
                `INSERT INTO unlisted_companies 
                 (name, logo_url, createdat, updatedat) 
                 VALUES ($1, $2, NOW(), NOW()) 
                 RETURNING id`,
                [normalizedRow.company_name, normalizedRow.logo_url]
              );
              company_id = newCompanyResult.rows[0].id;
            }

            // Check for duplicate share entry
            const existingShare = await client.query(
              `SELECT id FROM unlisted_shares 
               WHERE company_id = $1 
               AND price = $2 
               AND min_lot_size = $3 
               LIMIT 1`,
              [company_id, normalizedRow.price, normalizedRow.min_lot_size]
            );

            if (existingShare.rows.length > 0) {
              processingErrors.push({
                row: index + 1,
                error: "Duplicate share entry found",
                company: normalizedRow.company_name,
                data: rawRow
              });
              continue;
            }

            // Insert new share record
            const insertResult = await client.query(
              `INSERT INTO unlisted_shares 
               (company_id, price, quantity, min_lot_size, min_investment, 
                depository, depository_applicable, status, order_type, 
                createdat, updatedat) 
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NOW()) 
               RETURNING id, company_id, price`,
              [
                company_id,
                normalizedRow.price,
                normalizedRow.min_lot_size, // quantity = min_lot_size
                normalizedRow.min_lot_size,
                min_investment,
                normalizedRow.depository_applicable ? 'YES' : 'NO', // depository
                normalizedRow.depository_applicable,
                'ACTIVE', // Default status
                'SELL', // Default order_type
              ]
            );

            successfulInserts.push({
              row: index + 1,
              company: normalizedRow.company_name,
              price: normalizedRow.price,
              min_lot_size: normalizedRow.min_lot_size,
              share_id: insertResult.rows[0].id
            });

          } catch (rowError) {
            processingErrors.push({
              row: index + 1,
              error: rowError.message,
              data: rawRow
            });
          }
        }

        await client.query('COMMIT');
        
        // Clean up uploaded file
        try {
          fs.unlinkSync(req.file.path);
        } catch (unlinkError) {
          console.warn("Failed to delete uploaded file:", unlinkError);
        }

        res.status(200).json({
          message: "File processing completed",
          summary: {
            total_rows: rows.length,
            successful: successfulInserts.length,
            failed: processingErrors.length,
            success_rate: ((successfulInserts.length / rows.length) * 100).toFixed(2) + '%'
          },
          successful_inserts: successfulInserts,
          errors: processingErrors.length > 0 ? processingErrors : undefined
        });

      } catch (transactionError) {
        await client.query('ROLLBACK');
        console.error("Transaction error:", transactionError);
        
        // Clean up file on error
        try {
          fs.unlinkSync(req.file.path);
        } catch (unlinkError) {
          console.warn("Failed to delete uploaded file after rollback:", unlinkError);
        }
        
        res.status(500).json({
          message: "Transaction failed",
          error: transactionError.message
        });
      } finally {
        client.release();
      }
    };

    // Parse file based on extension
    if (ext === ".csv") {
      // Process CSV file
      fs.createReadStream(req.file.path)
        .pipe(csv())
        .on("data", (data) => rows.push(data))
        .on("end", processRows)
        .on("error", (error) => {
          console.error("CSV parsing error:", error);
          try {
            fs.unlinkSync(req.file.path);
          } catch (unlinkError) {
            console.warn("Failed to delete corrupted CSV file:", unlinkError);
          }
          res.status(400).json({ 
            message: "Failed to parse CSV file", 
            error: error.message 
          });
        });
    } else if (ext === ".xlsx" || ext === ".xls") {
      // Process Excel file
      try {
        const workbook = xlsx.readFile(req.file.path);
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = xlsx.utils.sheet_to_json(sheet);
        rows.push(...jsonData);
        await processRows();
      } catch (excelError) {
        console.error("Excel parsing error:", excelError);
        try {
          fs.unlinkSync(req.file.path);
        } catch (unlinkError) {
          console.warn("Failed to delete corrupted Excel file:", unlinkError);
        }
        res.status(400).json({ 
          message: "Failed to parse Excel file", 
          error: excelError.message 
        });
      }
    } else {
      try {
        fs.unlinkSync(req.file.path);
      } catch (unlinkError) {
        console.warn("Failed to delete unsupported file:", unlinkError);
      }
      res.status(400).json({ 
        message: "Unsupported file format. Only CSV and Excel files are allowed." 
      });
    }
  });
};

/* ===========================
   HELPER: Validate Share Data
=========================== */
const validateShareData = (data) => {
  const errors = [];
  
  if (!data.company_name || data.company_name.trim() === '') {
    errors.push("Company name is required");
  }
  
  if (isNaN(data.price) || data.price <= 0) {
    errors.push("Valid price greater than 0 is required");
  }
  
  if (isNaN(data.min_lot_size) || data.min_lot_size <= 0) {
    errors.push("Valid minimum lot size greater than 0 is required");
  }
  
  // Validate depository_applicable is boolean
  if (typeof data.depository_applicable !== 'boolean') {
    errors.push("Depository applicable must be a boolean value");
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};



/* ===========================
   UPLOAD CSV / EXCEL & UPDATE SHARES
=========================== */
export const uploadSharesCSV = async (req, res) => {
  uploadFile(req, res, async (err) => {
    if (err) return res.status(400).json({ message: err.message });
    if (!req.file)
      return res.status(400).json({ message: "File is required" });

    const ext = path.extname(req.file.originalname).toLowerCase();
    const rows = [];

    const processRows = async () => {
      let inserted = 0;
      let updated = 0;
      let skipped = [];

      try {
        for (const rawRow of rows) {
          const row = normalizeRow(rawRow);
          const {
            company_name,
            logo_url,
            price,
            quantity,
            min_lot_size,
            min_investment,
            depository,
          } = row;

          if (!company_name || !price) continue;

          const { rows: companyRows } = await pool.query(
            `SELECT id FROM unlisted_companies WHERE name ILIKE $1`,
            [company_name]
          );

          if (!companyRows.length) {
            skipped.push(company_name);
            continue;
          }

          const company_id = companyRows[0].id;

          if (logo_url) {
            await pool.query(
              "UPDATE unlisted_companies SET logo_url = $1 WHERE id = $2",
              [logo_url, company_id]
            );
          }

        const result = await pool.query(
  `INSERT INTO unlisted_shares
    (company_id, price, quantity, min_lot_size, min_investment, depository, createdat, updatedat)
   VALUES ($1,$2,$3,$4,$5,$6,NOW(),NOW())
   ON CONFLICT (company_id)
   DO UPDATE SET
     price = EXCLUDED.price,
     quantity = EXCLUDED.quantity,
     min_lot_size = EXCLUDED.min_lot_size,
     min_investment = EXCLUDED.min_investment,
     depository = EXCLUDED.depository,
     updatedat = NOW()
   RETURNING id`,
  [
    company_id,
    price,
    quantity,
    min_lot_size,
    min_investment,
    depository,
  ]
);

result.command === "INSERT" ? inserted++ : updated++;


          // result.rows[0].xmax === "0" ? inserted++ : updated++;
        }

        fs.unlinkSync(req.file.path);

        res.json({
          message: "File uploaded & shares updated successfully",
          inserted,
          updated,
          skipped,
        });
      } catch (error) {
        console.error("UPLOAD ERROR:", error);
        res.status(500).json({ message: "Failed to process file" });
      }
    };

    // CSV
    if (ext === ".csv") {
      fs.createReadStream(req.file.path)
        .pipe(csv())
        .on("data", (data) => rows.push(data))
        .on("end", processRows);
    } else {
      // Excel
      const workbook = xlsx.readFile(req.file.path);
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = xlsx.utils.sheet_to_json(sheet);
      rows.push(...jsonData);
      await processRows();
    }
  });
};
