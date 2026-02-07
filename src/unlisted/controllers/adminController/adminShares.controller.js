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
  // PDF → Excel converted
  if (row.__EMPTY_1) {
    return {
      company_name: row.__EMPTY_1?.trim(),
      price: Number(row.__EMPTY_2) || 0,
      quantity: 0,
      min_lot_size: Number(row.__EMPTY_4) || 0,
      min_investment:
        (Number(row.__EMPTY_2) || 0) * (Number(row.__EMPTY_4) || 0),
      depository: decodeHtml(row.__EMPTY_3),
    };
  }

  // Normal CSV / Excel
  return {
    company_name:
      row.company_name ||
      row["Shares Name"] ||
      row["Company Name"],

    logo_url:
      row.logo_url ||
      row["Logo"] ||
      row["Logo URL"],

    price: Number(row.price || row["Price"]) || 0,
    quantity: Number(row.quantity || row["Quantity"]) || 0,
    min_lot_size:
      Number(row.min_lot_size || row["Minimum Lot Size"]) || 0,
    min_investment:
      Number(row.min_investment || row["Applicable Price"]) || 0,
    depository: decodeHtml(
      row.depository || row["Depository Applicable"] || ""
    ),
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
             RETURNING xmax`,
            [
              company_id,
              price,
              quantity,
              min_lot_size,
              min_investment,
              depository,
            ]
          );

          result.rows[0].xmax === "0" ? inserted++ : updated++;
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
