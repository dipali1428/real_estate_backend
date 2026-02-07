import pool from "../../../config/db.js";
import multer from "multer";
import fs from "fs";
import path from "path";
import xlsx from "xlsx";

/* ===========================
   MULTER
=========================== */
const upload = multer({
  storage: multer.diskStorage({
    destination: "uploads/",
    filename: (req, file, cb) =>
      cb(null, Date.now() + path.extname(file.originalname)),
  }),
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    [".pdf", ".xls", ".xlsx"].includes(ext)
      ? cb(null, true)
      : cb(new Error("Only PDF / Excel allowed"));
  },
}).single("file");

/* ===========================
   NORMALIZE PDF → EXCEL ROW
=========================== */
const normalizeRow = (row) => ({
  company_name: row.__EMPTY_1 || row["Company Name"],
  price: Number(row.__EMPTY_2 || row["Price"]) || 0,
  min_lot_size: Number(row.__EMPTY_4 || row["Minimum Lot Size"]) || 0,
  depository: row.__EMPTY_3 || "",
});

/* ===========================
   PDF UPLOAD → FLUCTUATE SHARES
=========================== */
export const uploadSharesPdfAndUpdate = async (req, res) => {
  upload(req, res, async (err) => {
    if (err) return res.status(400).json({ message: err.message });
    if (!req.file)
      return res.status(400).json({ message: "File is required" });

    try {
      const workbook = xlsx.readFile(req.file.path);
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = xlsx.utils.sheet_to_json(sheet);

      for (const raw of rows) {
        const { company_name, price, min_lot_size, depository } =
          normalizeRow(raw);

        if (!company_name || !price) continue;

        // 1️⃣ Find company
        const { rows: company } = await pool.query(
          `SELECT id FROM unlisted_companies
           WHERE TRIM(LOWER(name)) = TRIM(LOWER($1))`,
          [company_name]
        );

        if (!company.length) continue;

        const company_id = company[0].id;
        const min_investment = price * min_lot_size;

        // 2️⃣ Check if share already exists
        const { rows: share } = await pool.query(
          `SELECT id FROM unlisted_shares WHERE company_id = $1`,
          [company_id]
        );

        if (share.length) {
          // 🔁 UPDATE (price fluctuation)
          await pool.query(
            `UPDATE unlisted_shares
             SET price = $1,
                 min_lot_size = $2,
                 min_investment = $3,
                 depository = $4,
                 updatedat = NOW()
             WHERE company_id = $5`,
            [price, min_lot_size, min_investment, depository, company_id]
          );
        } else {
          // ➕ INSERT (first time)
          await pool.query(
            `INSERT INTO unlisted_shares
             (company_id, price, quantity, min_lot_size, min_investment, depository, createdat, updatedat)
             VALUES ($1,$2,0,$3,$4,$5,NOW(),NOW())`,
            [
              company_id,
              price,
              min_lot_size,
              min_investment,
              depository,
            ]
          );
        }
      }

      fs.unlinkSync(req.file.path);

      res.json({
        success: true,
        message: "PDF uploaded & shares updated successfully",
      });
    } catch (e) {
      console.error("PDF UPLOAD ERROR:", e);
      res.status(500).json({ message: "Failed to process PDF" });
    }
  });
};
