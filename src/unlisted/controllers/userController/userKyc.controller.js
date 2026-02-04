// controllers/userController/userKyc.controller.js
import pool from "../../../config/db.js";

/* ============================
   GET USER KYC
============================ */
export const getUserKyc = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      `SELECT * FROM user_kyc WHERE user_id = $1`,
      [userId]
    );

    return res.status(200).json({
      success: true,
      data: result.rows[0] || null,
    });
  } catch (error) {
    console.error("GET USER KYC ERROR 👉", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch KYC details",
    });
  }
};

/* ============================
   SUBMIT / UPDATE USER KYC
============================ */
export const submitUserKyc = async (req, res) => {
  try {
    const userId = req.user.id;

    const {
      pan_number,
      id_proof_type,
      id_proof_number,
    } = req.body;

    await pool.query(
      `
      INSERT INTO user_kyc (
        user_id,
        pan_number,
        id_proof_type,
        id_proof_number,
        pan_document,
        id_proof_document,
        address_proof_document,
        bank_document,
        status
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'SUBMITTED')
      ON CONFLICT (user_id)
      DO UPDATE SET
        pan_number = EXCLUDED.pan_number,
        id_proof_type = EXCLUDED.id_proof_type,
        id_proof_number = EXCLUDED.id_proof_number,
        pan_document = EXCLUDED.pan_document,
        id_proof_document = EXCLUDED.id_proof_document,
        address_proof_document = EXCLUDED.address_proof_document,
        bank_document = EXCLUDED.bank_document,
        status = 'SUBMITTED',
        updated_at = NOW()
      `,
      [
        userId,
        pan_number,
        id_proof_type,
        id_proof_number,
        req.files?.pan?.[0]?.path,
        req.files?.id_proof?.[0]?.path,
        req.files?.address?.[0]?.path,
        req.files?.bank?.[0]?.path,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "KYC submitted successfully",
    });
  } catch (error) {
    console.error("SUBMIT KYC ERROR 👉", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/* ============================
   UPDATE USER KYC (OPTIONAL)
============================ */
export const updateUserKyc = async (req, res) => {
  try {
    const userId = req.user.id;

    await pool.query(
      `
      UPDATE user_kyc
      SET status = 'PENDING',
          updated_at = NOW()
      WHERE user_id = $1
      `,
      [userId]
    );

    return res.status(200).json({
      success: true,
      message: "KYC updated successfully",
    });
  } catch (error) {
    console.error("UPDATE KYC ERROR 👉", error);
    return res.status(500).json({
      success: false,
      message: "KYC update failed",
    });
  }
};
