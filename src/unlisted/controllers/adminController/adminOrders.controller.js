import pool from "../../../config/db.js";

/* ===========================
   GET ALL ORDERS
=========================== */
export const getAllOrders = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        o.id AS order_id,
        u.name AS user_name,
        c.name AS company_name,
        o.quantity,
        o.status,
        o.created_at,
        o.updated_at
      FROM orders o
      JOIN unlisted_users u ON u.id = o.user_id
      JOIN unlisted_companies c ON c.id = o.company_id
      ORDER BY o.created_at DESC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};


/* ===========================
   GET PENDING ORDERS
=========================== */
export const getPendingOrders = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        o.id AS order_id,
        u.name AS user_name,
        c.name AS company_name,
        s.price AS share_price,
        o.quantity,
        o.type AS order_type,
        o.status,
        o.created_at,
        o.updated_at
      FROM orders o
      JOIN unlisted_users u ON u.id = o.user_id
      JOIN unlisted_shares s ON s.id = o.share_id
      JOIN unlisted_companies c ON c.id = s.company_id
      WHERE o.status = 'PENDING'
      ORDER BY o.createdat DESC
    `);

    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

/* ===========================
   APPROVE ORDER
=========================== */
export const approveOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    if (!orderId) return res.status(400).json({ message: "Order ID is required" });

    await pool.query(
      `UPDATE orders SET status='APPROVED', updated_at=NOW() WHERE id=$1`,
      [orderId]
    );

    res.json({ message: "Order approved successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

/* ===========================
   REJECT ORDER
=========================== */
export const rejectOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    if (!orderId) return res.status(400).json({ message: "Order ID is required" });

    await pool.query(
      `UPDATE orders SET status='REJECTED', updated_at=NOW() WHERE id=$1`,
      [orderId]
    );

    res.json({ message: "Order rejected successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};
