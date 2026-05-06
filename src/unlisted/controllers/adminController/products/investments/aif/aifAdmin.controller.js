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

/**
 * Helper: get a value from an Excel row by trying multiple possible header names.
 */
const getCol = (row, ...keys) => {
  for (const key of keys) {
    if (row[key] !== undefined && row[key] !== null && row[key] !== "")
      return row[key];
  }
  return null;
};

/**
 * BULK UPLOAD AIF Funds from Excel
 */
export const uploadAIFFunds = async (req, res) => {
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
        const fund_name = (
          getCol(row, "Fund Name", "fund_name", "FundName", "FUND NAME") || ""
        )
          .toString()
          .trim();
        if (!fund_name) {
          skipped++;
          continue;
        }

        const category = getCol(row, "Category", "category") || "";
        const structure = getCol(row, "Structure", "structure") || "";
        const manager = getCol(row, "Manager", "manager") || "";
        const strategy = getCol(row, "Strategy", "strategy") || "";
        const sector_allocation = getCol(row, "Sector Allocation", "sector_allocation") || "";
        const stage_allocation = getCol(row, "Stage Allocation", "stage_allocation") || "";
        const min_investment = getCol(row, "Min Investment", "min_investment") || "₹1 Crore";
        const tenure = getCol(row, "Tenure", "tenure") || "";
        const target_irr = getCol(row, "Target IRR", "target_irr", "TargetIRR") || "";
        const management_fee = getCol(row, "Management Fee", "management_fee") || "";
        const performance_fee = getCol(row, "Performance Fee", "performance_fee") || "";
        const hurdle_rate = getCol(row, "Hurdle Rate", "hurdle_rate") || "";

        await client.query(
          `INSERT INTO aif_funds (
                        fund_name, category, structure, manager, strategy, 
                        sector_allocation, stage_allocation, min_investment, 
                        tenure, target_irr, management_fee, performance_fee, hurdle_rate
                    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
                    ON CONFLICT (fund_name) DO UPDATE SET
                        category = EXCLUDED.category,
                        structure = EXCLUDED.structure,
                        manager = EXCLUDED.manager,
                        strategy = EXCLUDED.strategy,
                        sector_allocation = EXCLUDED.sector_allocation,
                        stage_allocation = EXCLUDED.stage_allocation,
                        min_investment = EXCLUDED.min_investment,
                        tenure = EXCLUDED.tenure,
                        target_irr = EXCLUDED.target_irr,
                        management_fee = EXCLUDED.management_fee,
                        performance_fee = EXCLUDED.performance_fee,
                        hurdle_rate = EXCLUDED.hurdle_rate`,
          [
            fund_name,
            category,
            structure,
            manager,
            strategy,
            sector_allocation,
            stage_allocation,
            min_investment,
            tenure,
            target_irr,
            management_fee,
            performance_fee,
            hurdle_rate,
          ],
        );

        processed++;
      }

      await client.query("COMMIT");
      res.json({
        success: true,
        message: "AIF Funds uploaded successfully",
        processed,
        skipped,
      });
    } catch (error) {
      await client.query("ROLLBACK");
      console.error("AIF ADMIN UPLOAD ERROR:", error);
      res.status(500).json({ success: false, message: error.message });
    } finally {
      client.release();
    }
  });
};

/**
 * DELETE AIF Fund
 */
export const deleteFund = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query("DELETE FROM aif_funds WHERE id = $1", [id]);
    res.json({ success: true, message: "Fund deleted successfully" });
  } catch (err) {
    console.error("DELETE AIF FUND ERROR:", err);
    res.status(500).json({ success: false, message: "Failed to delete fund" });
  }
};
