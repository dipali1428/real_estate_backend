import pool from "../../../config/db.js";

/**
 * Get all KYC requests (Admin)
 */
export const getAllKycRequests = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        uk.*,
        u.email,
        u.name
      FROM user_kyc uk
      JOIN unlisted_users u ON u.id = uk.user_id
      ORDER BY uk.created_at DESC
    `);

    res.json({
      success: true,
      data: rows,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch KYC requests",
    });
  }
};

/**
 * Get KYC by User ID (Admin)
 */
export const getUserKycByUserId = async (req, res) => {
  try {
    const { userId } = req.params;

    const { rows } = await pool.query(
      `
      SELECT
        uk.*,
        u.email,
        u.name
      FROM user_kyc uk
      JOIN unlisted_users u ON u.id = uk.user_id
      WHERE uk.user_id = $1
      `,
      [userId]
    );

    if (!rows.length) {
      return res.status(404).json({
        success: false,
        message: "KYC not found for this user",
      });
    }

    res.json({
      success: true,
      data: rows[0],
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch user KYC",
    });
  }
};

/**
 * Approve KYC
 */
export const approveKyc = async (req, res) => {
  try {
    const { userId } = req.params;

    await pool.query(
      `
      UPDATE user_kyc
      SET
        status = 'APPROVED',
        rejection_reason = NULL,
        updated_at = NOW()
      WHERE user_id = $1
      `,
      [userId]
    );

    res.json({
      success: true,
      message: "KYC approved successfully",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to approve KYC",
    });
  }
};

/**
 * Reject KYC
 */
export const rejectKyc = async (req, res) => {
  try {
    const { userId } = req.params;
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({
        success: false,
        message: "Rejection reason is required",
      });
    }

    await pool.query(
      `
      UPDATE user_kyc
      SET
        status = 'REJECTED',
        rejection_reason = $2,
        updated_at = NOW()
      WHERE user_id = $1
      `,
      [userId, reason]
    );

    res.json({
      success: true,
      message: "KYC rejected successfully",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to reject KYC",
    });
  }
};
