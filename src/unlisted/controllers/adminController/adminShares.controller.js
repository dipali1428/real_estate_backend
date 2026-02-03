import pool from "../../../config/db.js";
import multer from "multer";
import csv from "csv-parser";
import fs from "fs";
import path from "path";

/* ===========================
   GET ALL SHARES
=========================== */
export const getAllShares = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT s.id AS share_id, c.name AS company_name, s.price, s.quantity,
             s.min_lot_size, s.min_investment, s.depository, s.createdat, s.updatedat
      FROM unlisted_shares s
      JOIN unlisted_companies c ON c.id = s.company_id
      ORDER BY s.createdat DESC
    `);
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
    const { company_id, price, quantity, min_lot_size, min_investment, depository } = req.body;
    if (!company_id || !price || !quantity)
      return res.status(400).json({ message: "company_id, price, and quantity are required" });

    const { rows } = await pool.query(
      `INSERT INTO unlisted_shares
        (company_id, price, quantity, min_lot_size, min_investment, depository, createdat, updatedat)
       VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
       RETURNING *`,
      [company_id, price, quantity, min_lot_size, min_investment, depository]
    );

    res.status(201).json({ message: "Share added successfully", share: rows[0] });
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
    const { share_id, price, quantity, min_lot_size, min_investment, depository } = req.body;
    if (!share_id) return res.status(400).json({ message: "Share ID is required" });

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
      [price, quantity, min_lot_size, min_investment, depository, share_id]
    );

    if (rows.length === 0) return res.status(404).json({ message: "Share not found" });

    res.json({ message: "Share updated successfully", share: rows[0] });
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
    if (!share_id) return res.status(400).json({ message: "Share ID is required" });

    const { rowCount } = await pool.query(`DELETE FROM unlisted_shares WHERE id = $1`, [share_id]);

    if (rowCount === 0) return res.status(404).json({ message: "Share not found" });

    res.json({ message: "Share deleted successfully" });
  } catch (err) {
    console.error("DELETE SHARE ERROR:", err);
    res.status(500).json({ message: "Failed to delete share" });
  }
};

/* ===========================
   CSV UPLOAD CONFIG
=========================== */
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});

const uploadCSV = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "text/csv") cb(null, true);
    else cb(new Error("Only CSV files are allowed"), false);
  }
}).single("file");

/* ===========================
   UPLOAD CSV & UPDATE SHARES
=========================== */
export const uploadSharesCSV = async (req, res) => {
  uploadCSV(req, res, (err) => {
    if (err) return res.status(400).json({ message: err.message });
    if (!req.file) return res.status(400).json({ message: "CSV file is required" });

    const results = [];
    fs.createReadStream(req.file.path)
      .pipe(csv())
      .on("data", (data) => results.push(data))
      .on("end", async () => {
        try {
          for (let row of results) {
            const { company_name, price, quantity, min_lot_size, min_investment, depository } = row;

            if (!company_name || !price || !quantity) continue;

            // Lookup company_id by name
            const { rows: companyRows } = await pool.query(
              "SELECT id FROM unlisted_companies WHERE name = $1",
              [company_name]
            );

            if (!companyRows[0]) {
              console.warn(`Company not found: ${company_name}, skipping row`);
              continue;
            }

            const company_id = companyRows[0].id;

            // Insert or update share
            await pool.query(
              `INSERT INTO unlisted_shares
                (company_id, price, quantity, min_lot_size, min_investment, depository, createdat, updatedat)
               VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
               ON CONFLICT (company_id) 
               DO UPDATE SET
                 price = EXCLUDED.price,
                 quantity = EXCLUDED.quantity,
                 min_lot_size = EXCLUDED.min_lot_size,
                 min_investment = EXCLUDED.min_investment,
                 depository = EXCLUDED.depository,
                 updatedat = NOW()`,
              [company_id, price, quantity, min_lot_size, min_investment, depository]
            );
          }

          // Remove CSV after processing
          fs.unlinkSync(req.file.path);

          res.json({ message: "CSV uploaded and shares updated successfully" });
        } catch (error) {
          console.error("CSV UPLOAD ERROR:", error);
          res.status(500).json({ message: "Failed to process CSV" });
        }
      });
  });
};
