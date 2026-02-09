import pool from "../../../config/db.js";
import multer from "multer";
import xlsx from "xlsx";
import fs from "fs";
import path from "path";

/* ===========================
   FILE UPLOAD CONFIG
=========================== */
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) =>
    cb(null, Date.now() + path.extname(file.originalname)),
});

const uploadFile = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowedExt = [".xls", ".xlsx"];
    if (!allowedExt.includes(path.extname(file.originalname).toLowerCase())) {
      return cb(new Error("Only XLS/XLSX files are allowed"));
    }
    cb(null, true);
  },
}).single("file");

/* ===========================
   GET ALL SHARES
=========================== */
export const getAllShares = async (req, res) => {
  try {
    const { rows } = await pool.query(
      "SELECT * FROM shares ORDER BY updated_at DESC"
    );
    res.json(rows);
  } catch (err) {
    console.error("GET SHARES ERROR:", err);
    res.status(500).json({ message: "Failed to fetch shares" });
  }
};

/* ===========================
   ADD SINGLE SHARE
=========================== */
export const addShare = async (req, res) => {
  try {
    const { shares_name, logo_url, price, min_lot_size, depository_applicable } = req.body;

    if (!shares_name || !price || !min_lot_size) {
      return res.status(400).json({ message: "Shares Name, Price, and Min Lot Size are required" });
    }

    const result = await pool.query(
      `INSERT INTO shares
         (shares_name, logo_url, price, depository_applicable, min_lot_size, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,NOW(),NOW())
       ON CONFLICT (shares_name)
       DO UPDATE SET
         logo_url = EXCLUDED.logo_url,
         price = EXCLUDED.price,
         depository_applicable = EXCLUDED.depository_applicable,
         min_lot_size = EXCLUDED.min_lot_size,
         updated_at = NOW()
       RETURNING id`,
      [shares_name, logo_url || null, price, depository_applicable || null, min_lot_size]
    );

    res.json({
      message: "Share added/updated successfully",
      id: result.rows[0].id,
    });
  } catch (err) {
    console.error("ADD SHARE ERROR:", err);
    res.status(500).json({ message: "Failed to add share" });
  }
};

/* ===========================
   UPDATE SINGLE SHARE
=========================== */
export const updateShare = async (req, res) => {
  try {
    const { id } = req.params;
    const { shares_name, logo_url, price, min_lot_size, depository_applicable } = req.body;

    if (!id) return res.status(400).json({ message: "Share ID is required" });

    const result = await pool.query(
      `UPDATE shares SET
         shares_name = COALESCE($1, shares_name),
         logo_url = COALESCE($2, logo_url),
         price = COALESCE($3, price),
         min_lot_size = COALESCE($4, min_lot_size),
         depository_applicable = COALESCE($5, depository_applicable),
         updated_at = NOW()
       WHERE id = $6
       RETURNING *`,
      [shares_name, logo_url, price, min_lot_size, depository_applicable, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: "Share not found" });
    }

    res.json({ message: "Share updated successfully", share: result.rows[0] });
  } catch (err) {
    console.error("UPDATE SHARE ERROR:", err);
    res.status(500).json({ message: "Failed to update share" });
  }
};

/* ===========================
   DELETE SINGLE SHARE
=========================== */
export const deleteShare = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) return res.status(400).json({ message: "Share ID is required" });

    const result = await pool.query(
      `DELETE FROM shares WHERE id = $1 RETURNING id`,
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: "Share not found" });
    }

    res.json({ message: "Share deleted successfully", id: result.rows[0].id });
  } catch (err) {
    console.error("DELETE SHARE ERROR:", err);
    res.status(500).json({ message: "Failed to delete share" });
  }
};

/* ===========================
   BULK UPLOAD SHARES FROM EXCEL
=========================== */
export const uploadShares = async (req, res) => {
  uploadFile(req, res, async (err) => {
    if (err) return res.status(400).json({ message: err.message });
    if (!req.file) return res.status(400).json({ message: "Excel file is required" });

    try {
      const workbook = xlsx.readFile(req.file.path);
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = xlsx.utils.sheet_to_json(sheet);

      let inserted = 0;
      let updated = 0;

      for (const rawRow of rows) {
        const shares_name = (rawRow["Shares Name"] || rawRow["shares name"] || "").toString().trim();
        const logo_url = rawRow["Logo URL"] || rawRow["logo url"] || null;
        const price = Number(rawRow["Price"] || rawRow["price"] || 0);
        const min_lot_size = Number(rawRow["Minimum Lot Size"] || rawRow["min lot size"] || 0);

        // ✅ Preserve actual Excel value, trim, and limit length to 50 chars
        let depository_applicable = (rawRow["Depository Applicable"] || rawRow["depository applicable"] || "").toString().trim().toUpperCase() || null;
        if (depository_applicable && depository_applicable.length > 50) {
          depository_applicable = depository_applicable.slice(0, 50);
        }

        if (!shares_name || price <= 0 || min_lot_size <= 0) continue;

        const result = await pool.query(
          `INSERT INTO shares
            (shares_name, logo_url, price, depository_applicable, min_lot_size, created_at, updated_at)
           VALUES ($1,$2,$3,$4,$5,NOW(),NOW())
           ON CONFLICT (shares_name)
           DO UPDATE SET
             logo_url = EXCLUDED.logo_url,
             price = EXCLUDED.price,
             depository_applicable = EXCLUDED.depository_applicable,
             min_lot_size = EXCLUDED.min_lot_size,
             updated_at = NOW()
           RETURNING id`,
          [shares_name, logo_url, price, depository_applicable, min_lot_size]
        );

        result.command === "INSERT" ? inserted++ : updated++;
      }

      fs.unlinkSync(req.file.path);

      res.json({
        message: "Excel file processed successfully",
        inserted,
        updated,
        total: rows.length,
      });
    } catch (error) {
      console.error("UPLOAD EXCEL ERROR:", error);
      res.status(500).json({ message: "Failed to process Excel file" });
    }
  });
};

/* ===========================
   EXPORT ALL FUNCTIONS
=========================== */
// export { getAllShares, addShare, updateShare, deleteShare, uploadShares };
