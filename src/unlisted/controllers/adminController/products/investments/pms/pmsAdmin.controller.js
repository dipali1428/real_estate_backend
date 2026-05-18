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

//Helper: get a value from an Excel row by trying multiple possible header names.
const getCol = (row, ...keys) => {
  for (const key of keys) {
    if (row[key] !== undefined && row[key] !== null && row[key] !== "")
      return row[key];
  }
  return null;
};
// NOTE: getAllPMSFunds lives in products/controller/investments/pms/pmsController.js
// Do NOT duplicate it here. Use the single route: GET /api/products/investments/pms/funds
//BULK UPLOAD PMS Funds from Excel
export const uploadPMSFunds = async (req, res) => {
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

        const description = getCol(row, "Description", "description") || "";
        const category = getCol(row, "Category", "category") || "";
        const risk_level =
          getCol(row, "Risk Level", "risk_level", "RiskLevel") || "Moderate";
        const min_investment =
          parseFloat(
            getCol(row, "Min Investment", "min_investment", "MinInvestment"),
          ) || 5000000;
        const aum = parseFloat(getCol(row, "AUM", "aum")) || null;
        const return_1y =
          parseFloat(getCol(row, "Return 1Y", "return_1y", "Return1Y")) || null;
        const return_3y =
          parseFloat(getCol(row, "Return 3Y", "return_3y", "Return3Y")) || null;
        const return_5y =
          parseFloat(getCol(row, "Return 5Y", "return_5y", "Return5Y")) || null;
        const benchmark = getCol(row, "Benchmark", "benchmark") || "";
        const inception_date = getCol(row, "Inception Date", "inception_date")
          ? new Date(getCol(row, "Inception Date", "inception_date"))
          : null;
        const portfolio_style =
          getCol(row, "Portfolio Style", "portfolio_style", "PortfolioStyle") ||
          "";
        const strategy_type =
          getCol(row, "Strategy Type", "strategy_type", "StrategyType") || "";
        // Handle JSON fields
        let sector_exposure = {};
        const rawSector = getCol(row, "Sector Exposure", "sector_exposure");
        if (rawSector) {
          try {
            sector_exposure =
              typeof rawSector === "string" ? JSON.parse(rawSector) : rawSector;
          } catch (e) {
            console.warn(`Failed to parse Sector Exposure for ${fund_name}`, e);
          }
        }

        let market_allocation = {};
        const rawMarket = getCol(row, "Market Allocation", "market_allocation");
        if (rawMarket) {
          try {
            market_allocation =
              typeof rawMarket === "string" ? JSON.parse(rawMarket) : rawMarket;
          } catch (e) {
            console.warn(
              `Failed to parse Market Allocation for ${fund_name}`,
              e,
            );
          }
        }
        const top_holdings = getCol(row, "Top Holdings", "top_holdings") || "";
        const notes = getCol(row, "Notes", "notes") || "";
        await client.query(
          `INSERT INTO tbl_pms_funds (
                        fund_name, description, category, risk_level, min_investment, 
                        aum, return_1y, return_3y, return_5y, benchmark, inception_date, 
                        portfolio_style, strategy_type, sector_exposure, market_allocation, 
                        top_holdings, notes, updated_at
                    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17, NOW())
                    ON CONFLICT (fund_name) DO UPDATE SET
                        description = EXCLUDED.description,
                        category = EXCLUDED.category,
                        risk_level = EXCLUDED.risk_level,
                        min_investment = EXCLUDED.min_investment,
                        aum = EXCLUDED.aum,
                        return_1y = EXCLUDED.return_1y,
                        return_3y = EXCLUDED.return_3y,
                        return_5y = EXCLUDED.return_5y,
                        benchmark = EXCLUDED.benchmark,
                        inception_date = EXCLUDED.inception_date,
                        portfolio_style = EXCLUDED.portfolio_style,
                        strategy_type = EXCLUDED.strategy_type,
                        sector_exposure = EXCLUDED.sector_exposure,
                        market_allocation = EXCLUDED.market_allocation,
                        top_holdings = EXCLUDED.top_holdings,
                        notes = EXCLUDED.notes,
                        updated_at = NOW()`,
          [
            fund_name,
            description,
            category,
            risk_level,
            min_investment,
            aum,
            return_1y,
            return_3y,
            return_5y,
            benchmark,
            inception_date,
            portfolio_style,
            strategy_type,
            JSON.stringify(sector_exposure),
            JSON.stringify(market_allocation),
            top_holdings,
            notes,
          ],
        );
        processed++;
      }
      await client.query("COMMIT");
      res.json({
        success: true,
        message: "PMS Funds uploaded successfully",
        processed,
        skipped,
      });
    } catch (error) {
      await client.query("ROLLBACK");
      console.error("PMS ADMIN UPLOAD ERROR:", error);
      res.status(500).json({ success: false, message: error.message });
    } finally {
      client.release();
    }
  });
};
//DELETE PMS Fund
export const deletePMSFund = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query("DELETE FROM tbl_pms_funds WHERE id = $1", [id]);
    res.json({ success: true, message: "Fund deleted successfully" });
  } catch (err) {
    console.error("DELETE PMS FUND ERROR:", err);
    res.status(500).json({ success: false, message: "Failed to delete fund" });
  }
};

// UPDATE PMS Fund
export const updatePMSFund = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      fund_name, description, category, risk_level, min_investment,
      aum, return_1y, return_3y, return_5y, benchmark, inception_date,
      portfolio_style, strategy_type, sector_exposure, market_allocation,
      top_holdings, notes
    } = req.body;
    const query = `
      UPDATE tbl_pms_funds SET
        fund_name = COALESCE($1, fund_name),
        description = COALESCE($2, description),
        category = COALESCE($3, category),
        risk_level = COALESCE($4, risk_level),
        min_investment = COALESCE($5, min_investment),
        aum = COALESCE($6, aum),
        return_1y = COALESCE($7, return_1y),
        return_3y = COALESCE($8, return_3y),
        return_5y = COALESCE($9, return_5y),
        benchmark = COALESCE($10, benchmark),
        inception_date = COALESCE($11, inception_date),
        portfolio_style = COALESCE($12, portfolio_style),
        strategy_type = COALESCE($13, strategy_type),
        sector_exposure = COALESCE($14, sector_exposure),
        market_allocation = COALESCE($15, market_allocation),
        top_holdings = COALESCE($16, top_holdings),
        notes = COALESCE($17, notes),
        updated_at = NOW()
      WHERE id = $18
      RETURNING *
    `;

    const values = [
      fund_name, description, category, risk_level, min_investment,
      aum, return_1y, return_3y, return_5y, benchmark, inception_date,
      portfolio_style, strategy_type,
      sector_exposure ? JSON.stringify(sector_exposure) : null,
      market_allocation ? JSON.stringify(market_allocation) : null,
      top_holdings, notes, id
    ];
    const { rows } = await pool.query(query, values);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: "PMS Fund not found" });
    }
    res.json({ success: true, message: "PMS Fund updated successfully", data: rows[0] });
  } catch (err) {
    console.error("UPDATE PMS FUND ERROR:", err);
    res.status(500).json({ success: false, message: "Failed to update PMS fund" });
  }
};
