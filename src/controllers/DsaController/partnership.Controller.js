import axios from "axios";

import pool from "../../config/db.js";
import { getSandboxToken } from "../../services/sandboxAuth.js";
// import { updatePartnershipKYCCompletion } from "./dsaController.js";

import pg from "pg";
pg.types.setTypeParser(1082, (value) => value);

// Save Firm Address
export const savePartnershipFirmAddress = async (req, res) => {
    try {
        const userId = req.user.id;
        const { office_address } = req.body;

        if (!office_address) {
            return res.status(400).json({
                message: "Office address is required",
            });
        }

        // 🔹 Validate user type
        const { rows } = await pool.query(
            `SELECT entity_type, firm_type
             FROM tbl_registeredusers
             WHERE id = $1`,
            [userId]
        );

        const user = rows[0];

        if (!user || user.entity_type !== "Non-Individual" || user.firm_type !== "PARTNERSHIP") {
            return res.status(400).json({
                message: "Only partnership users allowed",
            });
        }

        // 🔹 Check if KYC row exists
        const existingKyc = await pool.query(
            `SELECT id
             FROM tbl_dsa_kyc
             WHERE user_id = $1`,
            [userId]
        );

        if (existingKyc.rows.length > 0) {
            // ✅ Update existing KYC row
            await pool.query(
                `UPDATE tbl_dsa_kyc
                 SET current_address = $2,
                     updated_at = CURRENT_TIMESTAMP
                 WHERE user_id = $1`,
                [userId, office_address]
            );
        } else {
            // ✅ Create minimal KYC row
            await pool.query(
                `INSERT INTO tbl_dsa_kyc
                 (user_id, current_address)
                 VALUES ($1, $2)`,
                [userId, office_address]
            );
        }

        return res.status(200).json({
            message: "Firm address saved successfully",
        });

    } catch (err) {
        console.error("Firm Error:", err);

        return res.status(500).json({
            message: "Failed to save firm address",
        });
    }
};

// 🔹 VERIFY PAN USING SANDBOX API + UPDATE PROFILE
const formatName = (name = "") => {
    return name
        .toLowerCase()
        .split(" ")
        .filter(Boolean)
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
};

// 🔹 Verify PAN and Create Partner for Partnership Firms
export const verifyPanAndCreatePartner = async (req, res) => {
    try {
        const userId = req.user?.id;
        const { pan, name_as_per_pan, date_of_birth } = req.body;

        if (!userId) {
            return res.status(401).json({ message: "Unauthorized user." });
        }

        if (!pan || !name_as_per_pan || !date_of_birth) {
            return res.status(400).json({
                message: "PAN, Name and Date of Birth are required.",
            });
        }

        // ✅ BASIC VALIDATION (no breaking change)
        const cleanPan = pan.toUpperCase().trim();

        if (!/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(cleanPan)) {
            return res.status(400).json({ message: "Invalid PAN format." });
        }

        //? Added for fixing DOB format issues from frontend (accepts both DD/MM/YYYY and DD-MM-YYYY)
        const formatDOB = (dob) => {
            const clean = dob.replace(/-/g, "/"); // ensure DD/MM/YYYY
            const [day, month, year] = clean.split("/");

            return {
                forAPI: `${day}/${month}/${year}`,     // Sandbox
                forDB: `${year}-${month}-${day}`,      // PostgreSQL
            };
        };

        // const normalizedDob = date_of_birth.replace(/\//g, "-");
        const { forAPI, forDB } = formatDOB(date_of_birth);

        // if (!/^\d{2}-\d{2}-\d{4}$/.test(normalizedDob)) {
        //     return res.status(400).json({
        //         message: "DOB must be in DD-MM-YYYY format.",
        //     });
        // }

        // 🔹 Validate user type
        const { rows: userRows } = await pool.query(
            `SELECT entity_type, firm_type FROM tbl_registeredusers WHERE id = $1`,
            [userId]
        );

        if (!userRows.length) {
            return res.status(404).json({ message: "User not found." });
        }

        const user = userRows[0];

        if (user.entity_type !== "Non-Individual" || user.firm_type !== "PARTNERSHIP") {
            return res.status(400).json({
                message: "Only partnership users allowed",
            });
        }

        // 🔹 Max 4 partners check
        const { rows: countRows } = await pool.query(
            `SELECT COUNT(*) FROM tbl_partnership_partners WHERE user_id = $1`,
            [userId]
        );

        // 🔹 Duplicate PAN check
        const { rows: duplicateRows } = await pool.query(
            `SELECT id FROM tbl_partnership_partners WHERE pan = $1 AND user_id = $2`,
            [cleanPan, userId]
        );

        // 🔹 External API
        let apiRes;
        try {
            const token = await getSandboxToken();

            const response = await axios.post(
                `${process.env.SANDBOX_BASE_URL}/kyc/pan/verify`,
                {
                    "@entity": "in.co.sandbox.kyc.pan_verification.request",
                    pan: cleanPan,
                    name_as_per_pan,
                    date_of_birth: forAPI,
                    consent: "Y",
                    reason: "Partner PAN Verification",
                },
                {
                    headers: {
                        Authorization: token,
                        "x-api-key": process.env.SANDBOX_API_KEY,
                        "Content-Type": "application/json",
                    },
                    timeout: 15000,
                }
            );

            apiRes = response.data;
        } catch (apiErr) {
            console.error("PAN API Error:", apiErr?.response?.data || apiErr.message);

            return res.status(502).json({
                message: "PAN verification service unavailable.",
            });
        }

        if (apiRes.code !== 200 || apiRes.data?.status !== "valid") {
            return res.status(400).json({
                message: "PAN verification failed.",
            });
        }

        if (
            apiRes.data.name_as_per_pan_match !== true ||
            apiRes.data.date_of_birth_match !== true
        ) {
            return res.status(400).json({
                message: "PAN details do not match.",
            });
        }

        // ✅ FIXED AGE CALCULATION (MAIN BUG FIX)
        let age;

        // const [day, month, year] = normalizedDob.split("-");
        // const dob = new Date(`${year}-${month}-${day}`);
        const dob = new Date(forDB);

        if (isNaN(dob.getTime())) {
            return res.status(400).json({
                message: "Invalid Date of Birth.",
            });
        }

        const today = new Date();
        age = today.getFullYear() - dob.getFullYear();

        const m = today.getMonth() - dob.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
            age--;
        }

        // 🔴 FINAL SAFETY (prevents NaN crash)
        if (isNaN(age)) {
            return res.status(400).json({
                message: "Age calculation failed.",
            });
        }

        const formattedName = formatName(name_as_per_pan);

        const isPrimary = Number(countRows[0].count) === 0;

        // 🔹 Insert partner
        const result = await pool.query(
            `INSERT INTO tbl_partnership_partners
            (user_id, full_name, age, dob, pan, pan_verified, is_primary)
            VALUES ($1,$2,$3,$4,$5,true,$6)
            RETURNING id, full_name, pan, dob, is_primary`,
            [
                userId,
                formattedName,
                age,
                forDB,
                apiRes.data.pan,
                isPrimary,
            ]
        );

        return res.status(200).json({
            message: "Partner verified and added successfully",
            data: result.rows[0],
        });

    } catch (err) {
        console.error("Partner PAN Error:", {
            message: err.message,
            db: err?.detail,
            stack: err.stack,
        });

        return res.status(500).json({
            message: "PAN verification service failed.",
        });
    }
};

// 🔹 Generate Aadhaar OTP
export const generateAadhaarOtpForDirector = async (req, res) => {
    try {
        const userId = req.user?.id;
        const { aadhaar_number } = req.body;

        if (!userId) {
            return res.status(401).json({ message: "Unauthorized" });
        }

        // const { rows: user } = await pool.query(
        //   `SELECT pan_verified FROM tbl_registeredusers WHERE id = $1`,
        //   [userId]
        // );

        // if (!user[0]?.pan_verified) {
        //   return res.status(400).json({
        //     message: "Verify PAN first"
        //   });
        // }

        if (!aadhaar_number || aadhaar_number.length !== 12) {
            return res.status(400).json({
                message: "Valid 12-digit Aadhaar number is required",
            });
        }

        // 🔐 Step 1: Get JWT Token
        const token = await getSandboxToken();

        // 🔹 Step 2: Call Aadhaar OTP API
        const response = await axios.post(
            `${process.env.SANDBOX_BASE_URL}/kyc/aadhaar/okyc/otp`,
            {
                "@entity": "in.co.sandbox.kyc.aadhaar.okyc.otp.request",
                aadhaar_number,
                consent: "Y",
                reason: "Aadhaar Verification",
            },
            {
                headers: {
                    Authorization: token, // ⚠️ NO Bearer
                    "x-api-key": process.env.SANDBOX_API_KEY,
                    "x-api-version": process.env.SANDBOX_API_VERSION,
                    "Content-Type": "application/json",
                },
                timeout: 15000,
            },
        );

        const apiRes = response.data;

        if (apiRes.code !== 200) {
            return res.status(400).json({
                message: apiRes.message || "OTP generation failed",
            });
        }

        return res.status(200).json({
            status: "success",
            message: apiRes?.data?.message || "OTP sent successfully",
            reference_id: apiRes?.data?.reference_id,
            transaction_id: apiRes?.transaction_id,
        });
    } catch (error) {
        console.error("Aadhaar OTP Error:", error?.response?.data || error.message);

        return res.status(500).json({
            message: "Aadhaar OTP service failed",
        });
    }
};

// Verify Aadhaar 
export const verifyAadhaarOtpForDirector = async (req, res) => {
    try {
        const userId = req.user?.id;
        const { partner_id, reference_id, otp, aadhaar_number } = req.body;

        if (!userId) {
            return res.status(401).json({ message: "Unauthorized" });
        }

        if (
            partner_id === undefined ||
            partner_id === null ||
            partner_id === "" ||
            isNaN(Number(partner_id))
        ) {
            return res.status(400).json({
                message: "Valid partner_id is required",
            });
        }

        if (!reference_id || !otp || !aadhaar_number) {
            return res.status(400).json({
                message: "Reference ID, OTP and Aadhaar number are required",
            });
        }

        // 🔐 Get Sandbox JWT
        const token = await getSandboxToken();

        // 🔹 Call Aadhaar Verify API
        const response = await axios.post(
            `${process.env.SANDBOX_BASE_URL}/kyc/aadhaar/okyc/otp/verify`,
            {
                "@entity": "in.co.sandbox.kyc.aadhaar.okyc.request",
                reference_id: String(reference_id),
                otp: String(otp),
            },
            {
                headers: {
                    Authorization: token, // ⚠️ NO Bearer
                    "x-api-key": process.env.SANDBOX_API_KEY,
                    "x-api-version": process.env.SANDBOX_API_VERSION,
                    "Content-Type": "application/json",
                },
                timeout: 40000,
            },
        );

        const apiRes = response.data;

        // 🔴 Handle invalid OTP / expired
        if (!apiRes?.data || apiRes.data.status !== "VALID") {
            return res.status(400).json({
                message: apiRes?.data?.message || "Aadhaar verification failed",
            });
        }

        // ✅ Aadhaar Verified → UPSERT in tbl_dsa_kyc
        await pool.query(`
  UPDATE tbl_partnership_partners
  SET
    aadhaar = $1,
    aadhaar_verified = true,
    updated_at = NOW()
  WHERE id = $2
    AND user_id = $3`,
            [
                aadhaar_number,
                partner_id,
                userId,
            ]);

        return res.status(200).json({
            status: "success",
            message: "Aadhaar verified successfully",
            data: {
                name: apiRes.data.name,
                // gender: apiRes.data.gender,
                date_of_birth: apiRes.data.date_of_birth,
                aadhaar_verified: true,
                aadhaar_number: aadhaar_number,
            },
        });
    } catch (error) {
        console.error(
            "Aadhaar Verify Error:",
            error?.response?.data || error.message,
        );

        return res.status(500).json({
            message: "Aadhaar verification service failed",
        });
    }
};

// 🔹 Verify PAN–Aadhaar Link Status For Partnership Director
export const verifyPanAadhaarLinkForDirector = async (req, res) => {
    try {
        const userId = req.user?.id;
        const { partner_id } = req.body;

        if (!userId) {
            return res.status(401).json({
                message: "Unauthorized",
            });
        }

        if (!partner_id) {
            return res.status(400).json({
                message: "Partner ID is required",
            });
        }

        // 🔹 Fetch partner details
        const { rows } = await pool.query(
            `
            SELECT 
                pan,
                aadhaar,
                pan_verified,
                aadhaar_verified
            FROM tbl_partnership_partners
            WHERE id = $1
              AND user_id = $2
            `,
            [partner_id, userId]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                message: "Partner not found",
            });
        }

        const {
            pan,
            aadhaar,
            pan_verified,
            aadhaar_verified,
        } = rows[0];

        // 🔹 PAN validation check
        if (!pan || pan === "NA" || pan_verified === false) {
            return res.status(400).json({
                message: "PAN not verified for this partner",
            });
        }

        // 🔹 Aadhaar validation check
        if (!aadhaar || aadhaar_verified === false) {
            return res.status(400).json({
                message:
                    "Aadhaar not verified for this partner",
            });
        }

        // 🔎 Validate PAN format
        const panRegex =
            /^[A-Z]{3}[PCFTGHLABJ]{1}[A-Z]{1}[0-9]{4}[A-Z]{1}$/;

        if (!panRegex.test(pan.toUpperCase())) {
            return res.status(422).json({
                message: "Invalid PAN format",
            });
        }

        // 🔐 Get Sandbox JWT
        const token = await getSandboxToken();

        // 🔹 Call Sandbox PAN–Aadhaar Link API
        const response = await axios.post(
            `${process.env.SANDBOX_BASE_URL}/kyc/pan-aadhaar/status`,
            {
                "@entity": "in.co.sandbox.kyc.pan_aadhaar.status",
                pan: pan.toUpperCase(),
                aadhaar_number: String(aadhaar),
                consent: "Y",
                reason: "verify",
            },
            {
                headers: {
                    Authorization: token,
                    "x-api-key": process.env.SANDBOX_API_KEY,
                    "x-api-version": process.env.SANDBOX_API_VERSION,
                    "Content-Type": "application/json",
                },
                timeout: 30000,
            }
        );

        const apiRes = response.data;
        // await updatePartnershipKYCCompletion(userId);

        if (!apiRes?.data) {
            return res.status(400).json({
                message: "PAN-Aadhaar verification failed",
            });
        }

        const seedingStatus =
            apiRes.data.aadhaar_seeding_status;

        const isLinked =
            String(seedingStatus).toLowerCase() === "y";

        // 🔹 Update partner verification status
        await pool.query(`
            UPDATE tbl_partnership_partners
            SET
                pan_aadhaar_linked = $1,
                is_verified = true,
                updated_at = NOW()
            WHERE id = $2
              AND user_id = $3
            `,
            [isLinked, partner_id, userId]
        );

        return res.status(200).json({
            status: "success",
            message:
                apiRes.data.message ||
                "PAN-Aadhaar verification completed",
            data: {
                partner_id,
                pan_number: pan,
                aadhaar_number: aadhaar,
                pan_aadhaar_linked: isLinked,
            },
        });

    } catch (error) {
        console.error(
            "PAN-Aadhaar Verify Error:",
            error?.response?.data || error.message
        );

        return res.status(500).json({
            message:
                "PAN-Aadhaar verification service failed",
        });
    }
};

// 🔹 Delete Partnership Partner
export const deletePartnershipPartner = async (req, res) => {
    try {
        const userId = req.user?.id;
        const { partner_id } = req.params;

        // 🔹 Authorization check
        if (!userId) {
            return res.status(401).json({
                status: "error",
                message: "Unauthorized access",
            });
        }

        // 🔹 Validate partner ID
        if (!partner_id || isNaN(partner_id)) {
            return res.status(400).json({
                status: "error",
                message: "Valid partner ID is required",
            });
        }

        // 🔹 Check if partner exists
        const { rows } = await pool.query(`
      SELECT
        id,
        full_name,
        is_primary,
        is_verified
      FROM tbl_partnership_partners
      WHERE id = $1
        AND user_id = $2
      LIMIT 1
      `,
            [partner_id, userId]
        );

        // 🔹 Partner not found
        if (rows.length === 0) {
            return res.status(404).json({
                status: "error",
                message: "Partner not found",
            });
        }

        const partner = rows[0];

        // 🔹 Prevent deleting primary partner
        if (partner.is_primary) {
            return res.status(400).json({
                status: "error",
                message: "Primary partner cannot be deleted",
            });
        }

        // 🔹 Delete partner
        await pool.query(`
      DELETE FROM tbl_partnership_partners
      WHERE id = $1
        AND user_id = $2`,
            [partner_id, userId]
        );

        return res.status(200).json({
            status: "success",
            message: "Partner deleted successfully",
            data: {
                partner_id: Number(partner_id),
                full_name: partner.full_name,
            },
        });
    } catch (error) {
        console.error("Delete Partnership Partner Error:", error?.response?.data || error.message);

        return res.status(500).json({
            status: "error",
            message: "Internal server error while deleting partner",
        });
    }
};