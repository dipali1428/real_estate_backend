import pool from "../../../config/db.js";

/**
 * Get all orders (Admin)
 */
export const getAllOrders = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        o.*,
        u.email,
        c.company_name
      FROM orders o
      JOIN users u ON u.id = o.user_id
      JOIN companies c ON c.id = o.company_id
      ORDER BY o.created_at DESC
    `);

    res.json({ success: true, data: rows });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false });
  }
};

/**
 * Get pending orders
 */
export const getPendingOrders = async (req, res) => {
  const { rows } = await pool.query(`
    SELECT *
    FROM orders
    WHERE status = 'PENDING'
    ORDER BY created_at DESC
  `);

  res.json({ success: true, data: rows });
};

/**
 * Approve order
 */
export const approveOrder = async (req, res) => {
  const { orderId } = req.params;

  await pool.query(
    `
    UPDATE orders
    SET status = 'APPROVED',
        updated_at = NOW()
    WHERE id = $1
    `,
    [orderId]
  );

  res.json({
    success: true,
    message: "Order approved successfully",
  });
};

/**
 * Reject order
 */
export const rejectOrder = async (req, res) => {
  const { orderId } = req.params;
  const { reason } = req.body;

  await pool.query(
    `
    UPDATE orders
    SET status = 'REJECTED',
        rejection_reason = $2,
        updated_at = NOW()
    WHERE id = $1
    `,
    [orderId, reason]
  );

  res.json({
    success: true,
    message: "Order rejected successfully",
  });
};
