import pool from "../../../../../../config/db.js";
import xlsx from "xlsx";
import multer from "multer";
import path from "path";

// Multer Config for Memory Storage
const storage = multer.memoryStorage();
export const uploadFile = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowedExt = [".xls", ".xlsx"];
    if (!allowedExt.includes(path.extname(file.originalname).toLowerCase())) {
      return cb(new Error("Only XLS/XLSX files are allowed"));
    }
    cb(null, true);
  },
}).single("file");

// Helper: get a value from an Excel row by trying multiple possible header names.
const getCol = (row, ...keys) => {
  for (const key of keys) {
    if (row[key] !== undefined && row[key] !== null && row[key] !== "")
      return row[key];
  }
  return null;
};

// BULK UPLOAD Home Loan Plans from Excel
export const uploadHomeLoanPlans = async (req, res) => {
  uploadFile(req, res, async (err) => {
    if (err)
      return res.status(400).json({ success: false, message: err.message });
    if (!req.file)
      return res
        .status(400)
        .json({ success: false, message: "Excel file required" });

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const workbook = xlsx.read(req.file.buffer, { type: "buffer" });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = xlsx.utils.sheet_to_json(sheet, { raw: true });

      if (!rows.length) throw new Error("Excel file is empty");

      let processed = 0;
      let skipped = 0;

      for (const row of rows) {
        const bank_name = (
          getCol(row, "Bank Name", "bank_name", "BankName", "BANK NAME") || ""
        )
          .toString()
          .trim();
        const category = (
          getCol(row, "Category", "category") || ""
        )
          .toString()
          .trim();
        if (!bank_name || !category) {
          skipped++;
          continue;
        }

        const interest_rate = getCol(row, "Interest Rate", "interest_rate", "ROI", "Interest") || "";
        const processing_fee = getCol(row, "Processing Fee", "processing_fee", "Fee") || "";
        const color = getCol(row, "Color", "color") || "blue";
        
        let benefits = [];
        const rawBenefits = getCol(row, "Benefits", "benefits");
        if (rawBenefits) {
          if (typeof rawBenefits === "string") {
            benefits = rawBenefits.split(",").map(b => b.trim());
          } else if (Array.isArray(rawBenefits)) {
            benefits = rawBenefits;
          }
        }

        await client.query(
          `INSERT INTO tbl_home_loan_plans (
                bank_name, category, interest_rate, processing_fee, benefits, color, is_active, updated_at
            ) VALUES ($1, $2, $3, $4, $5, $6, true, NOW())
            ON CONFLICT (bank_name, category) DO UPDATE SET
                interest_rate = EXCLUDED.interest_rate,
                processing_fee = EXCLUDED.processing_fee,
                benefits = EXCLUDED.benefits,
                color = EXCLUDED.color,
                is_active = true,
                updated_at = NOW()`,
          [
            bank_name,
            category,
            interest_rate,
            processing_fee,
            JSON.stringify(benefits),
            color
          ],
        );
        processed++;
      }
      await client.query("COMMIT");
      res.json({
        success: true,
        message: "Home Loan plans uploaded successfully",
        processed,
        skipped,
      });
    } catch (error) {
      await client.query("ROLLBACK");
      console.error("HOME LOAN ADMIN UPLOAD ERROR:", error);
      res.status(500).json({ success: false, message: error.message });
    } finally {
      client.release();
    }
  });
};

// DELETE Home Loan Plan
export const deleteHomeLoanPlan = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query("DELETE FROM tbl_home_loan_plans WHERE id = $1", [id]);
    res.json({ success: true, message: "Plan deleted successfully" });
  } catch (err) {
    console.error("DELETE HOME LOAN PLAN ERROR:", err);
    res.status(500).json({ success: false, message: "Failed to delete plan" });
  }
};

// UPDATE Home Loan Plan
export const updateHomeLoanPlan = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      bank_name, category, interest_rate, processing_fee, benefits, color, is_active
    } = req.body;
    
    const query = `
      UPDATE tbl_home_loan_plans SET
        bank_name = COALESCE($1, bank_name),
        category = COALESCE($2, category),
        interest_rate = COALESCE($3, interest_rate),
        processing_fee = COALESCE($4, processing_fee),
        benefits = COALESCE($5, benefits),
        color = COALESCE($6, color),
        is_active = COALESCE($7, is_active),
        updated_at = NOW()
      WHERE id = $8
      RETURNING *
    `;

    const values = [
      bank_name,
      category,
      interest_rate,
      processing_fee,
      benefits ? JSON.stringify(benefits) : null,
      color,
      is_active,
      id
    ];
    
    const { rows } = await pool.query(query, values);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: "Home Loan plan not found" });
    }
    res.json({ success: true, message: "Home Loan plan updated successfully", data: rows[0] });
  } catch (err) {
    console.error("UPDATE HOME LOAN PLAN ERROR:", err);
    res.status(500).json({ success: false, message: "Failed to update plan" });
  }
};

