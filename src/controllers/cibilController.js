import pool from "../config/db.js";
import axios from "axios";
import { generateCibilPdf } from "../utils/generateCibilPdf.js";

// CIBIL Pre-check to validate if user has bureau data based on mobile number
export const preCheckCibilRequest = async (req, res) => {
  const { mobile, fullName, email, pan } = req.body;
  const sanitizedPan = pan?.toUpperCase() || null;

  try {
    // 1. Basic Validation
    if (!mobile) {
      return res.status(400).json({ success: false, message: "Mobile number is required." });
    }

    if (!/^[6-9]\d{9}$/.test(mobile)) {
      await pool.query(
        `INSERT INTO tbl_cibil_prefill_logs 
         (mobile, full_name, email, pan, status, eligible, failure_reason) 
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [mobile, fullName, email, sanitizedPan, "FAILED", false, "INVALID_MOBILE"]
      );
      return res.status(400).json({ success: false, message: "Invalid mobile number." });
    }

    // 2. Prepare Name for API
    const nameParts = fullName ? fullName.trim().split(/\s+/) : ["", ""];
    const firstName = nameParts[0] || "";
    const lastName = nameParts.length > 1 ? nameParts.slice(1).join(" ") : "";

    // 3. API Payload (Using new keywords: mobile_number, first_name, last_name)
    const payload = {
      api_id: process.env.CIBIL_API_ID,
      api_key: process.env.CIBIL_API_KEY,
      token_id: "",
      mobile_number: mobile,
      first_name: firstName,
      last_name: lastName,
    };

    const response = await axios.post(
      `${process.env.CIBIL_URL}/srv4/credit-report/prefill`,
      payload,
      { headers: { "Content-Type": "application/json" }, timeout: 40000 }
    );

    const bureauData = response?.data?.data;
    const apiMessage = response?.data?.message?.toLowerCase();

    // 4. Check for "No Record Found" 
    // The new API returns status 200 even for "no record found"
    if (!bureauData || apiMessage === "no record found" || bureauData?.idspay_message === "no record found") {
      await pool.query(
        `INSERT INTO tbl_cibil_prefill_logs 
         (mobile, full_name, email, pan, status, eligible, failure_reason, raw_response) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          mobile,
          fullName,
          email,
          sanitizedPan,
          "NOT_FOUND",
          false,
          "NO_BUREAU_RECORD",
          JSON.stringify(response.data)
        ]
      );

      return res.status(200).json({
        success: true,
        eligible: false,
        message: "No bureau record found for this mobile number.",
      });
    }

    // 5. Success Logic (Record Found)
    await pool.query(
      `INSERT INTO tbl_cibil_prefill_logs 
       (mobile, full_name, email, pan, status, eligible, raw_response) 
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        mobile,
        fullName,
        email,
        sanitizedPan,
        "SUCCESS",
        true,
        JSON.stringify(bureauData)
      ]
    );

    return res.status(200).json({
      success: true,
      eligible: true,
      message: "User bureau record found.",
      data: bureauData // Optional: return the prefilled data to the frontend
    });

  } catch (error) {
    // 6. Save data even if the API call itself fails (Network error / Timeout)
    await pool.query(
      `INSERT INTO tbl_cibil_prefill_logs 
       (mobile, full_name, email, pan, status, eligible, failure_reason, raw_response) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        mobile, 
        fullName, 
        email, 
        sanitizedPan, 
        "FAILED", 
        false, 
        error.code === "ECONNABORTED" ? "TIMEOUT" : "API_ERROR",
        JSON.stringify(error?.response?.data || { error: error.message })
      ]
    );

    console.error("Pre CIBIL Check Error:", error?.response?.data || error);

    return res.status(500).json({
      success: false,
      message: "Unable to verify bureau details.",
    });
  }
};

// Check CIBIL Score
export const checkCibilScore = async (req, res) => {
  try {
    const { fullName, email, mobile, pan, gender, dob } = req.body;

    // 🔸 Validation
    if (!fullName || !email || !mobile || !pan || !dob || !gender)
      return res.status(400).json({ message: "All fields are required." });

    // 🔸 Check for existing recent request (optional)
    const existing = await pool.query(
      `SELECT * FROM tbl_cibil_requests 
       WHERE pan = $1 OR email = $2 OR mobile = $3 
       ORDER BY created_at DESC LIMIT 1`,
      [pan, email, mobile]
    );

    if (existing.rows.length > 0) {
      return res.status(400).json({
        message: "CIBIL check already requested recently for you.",
      });
    }

    // Pre-check validation to ensure user has bureau data before allowing score check
    const precheck = await pool.query(
      `SELECT * FROM tbl_cibil_prefill_logs 
      WHERE mobile = $1
      AND status = 'SUCCESS'
      AND created_at >= NOW() - INTERVAL '30 minutes'
      ORDER BY created_at DESC
      LIMIT 1`,
      [mobile]
    );

    if (!precheck.rows.length) {
      return res.status(400).json({
        success: false,
        message: "Pre-check expired. Please verify mobile again."
      });
    }

    // User may enter different PAN manually, so we need to validate it against the pre-check response to prevent mismatch
    const precheckData = precheck.rows[0]?.raw_response?.data;
    const validPanList = precheckData?.pan_number || [];

    if (
      validPanList.length &&
      !validPanList.includes(pan.toUpperCase())
    ) {
      return res.status(400).json({
        success: false,
        message: "PAN does not match bureau records."
      });
    }

    // Optional: Validate name against bureau data to prevent mismatch (can be relaxed if needed)
    const bureauName = precheckData?.full_name?.trim()?.toLowerCase();
    const requestName = fullName?.trim()?.toLowerCase();

    if (bureauName && bureauName !== requestName) {
      return res.status(400).json({
        success: false,
        message: "Name does not match bureau records."
      });
    }

    // 🔹 Prepare CIBIL API Body
    const cibilPayload = {
      api_id: process.env.CIBIL_API_ID,
      api_key: process.env.CIBIL_API_KEY,
      token_id: "",
      name: fullName,
      mobile: mobile,
      pan: pan.toUpperCase(),
      gender: gender,
      consent: "Y",
    };

    // 🔹 Call External CIBIL API
    const cibilResponse = await axios.post(
      `${process.env.CIBIL_URL}/srv3/credit-report/transunion`,
      cibilPayload,
      {
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    // 🔹 Extract score from response (adjust based on real API response)
    const score = cibilResponse.data
      ?.data
      ?.GetCustomerAssetsResponse
      ?.GetCustomerAssetsSuccess
      ?.Asset
      ?.TrueLinkCreditReport
      ?.Borrower
      ?.CreditScore
      ?.riskScore;

    // 🔸 Insert record with score pending
    const insertQuery = `
      INSERT INTO tbl_cibil_requests 
      (full_name, email, mobile, pan, dob, gender, cibil_score, status, raw_report)
      VALUES ($1, $2, $3, $4, $5, $6, $7, 'COMPLETED', $8)
      RETURNING request_id, full_name, email, mobile, pan, dob, gender, created_at;
    `;

    const { rows } = await pool.query(insertQuery, [
      fullName,
      email,
      mobile,
      pan.toUpperCase(),
      dob,
      gender,
      score,
      cibilResponse.data,
    ]);

    const queryResult = rows[0];

    return res.status(201).json({
      message: "Your CIBIL score retrieved successfully.",
      cibil_score: score,
      data: queryResult,
      cibilPayload: cibilResponse.data,
    });
  } catch (err) {
    console.error("CIBIL Check Error:", err?.response?.data || err.message);

    return res.status(err?.response?.status || 500).json({
      success: false,
      message: err?.response?.data?.message || "Unable to fetch CIBIL score.",
    });
  }
};

// Download CIBIL Report as PDF
export const downloadCibilReport = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      "SELECT raw_report FROM tbl_cibil_requests WHERE request_id = $1",
      [id]
    );

    if (!result.rows.length)
      return res.status(404).json({ message: "Report not found" });

    const rawReport = result.rows[0].raw_report;

    const pdfBuffer = await generateCibilPdf(rawReport);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=cibil-report.pdf`
    );

    return res.send(pdfBuffer);
  } catch (err) {
    console.error("Cibil Error :", err);
    return res.status(500).json({ message: "PDF generation failed" });
  }
};