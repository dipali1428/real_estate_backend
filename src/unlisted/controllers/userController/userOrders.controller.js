import pool from "../../../config/db.js";

/**
 * Place BUY order
 */
export const placeBuyOrder = async (req, res) => {
  try {
    const userId = req.user.id;
    const { company_id, quantity, price } = req.body;

    await pool.query(
      `
      INSERT INTO orders (user_id, company_id, order_type, quantity, price)
      VALUES ($1,$2,'BUY',$3,$4)
      `,
      [userId, company_id, quantity, price]
    );

    res.status(201).json({
      success: true,
      message: "Buy order placed successfully",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false });
  }
};

/**
 * Place SELL order
 */
export const placeSellOrder = async (req, res) => {
  try {
    const userId = req.user.id;
    const { company_id, quantity, price } = req.body;

    await pool.query(
      `
      INSERT INTO orders (user_id, company_id, order_type, quantity, price)
      VALUES ($1,$2,'SELL',$3,$4)
      `,
      [userId, company_id, quantity, price]
    );

    res.status(201).json({
      success: true,
      message: "Sell order placed successfully",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false });
  }
};

/**
 * Get logged-in user's orders
 */
export const getUserOrders = async (req, res) => {
  try {
    const userId = req.user.id;

    const { rows } = await pool.query(
      `
      SELECT
        o.*,
        c.name AS company_name
      FROM orders o
      JOIN unlisted_companies c ON c.id = o.company_id
      WHERE o.user_id = $1
      ORDER BY o.created_at DESC
      `,
      [userId]
    );

    res.json({
      success: true,
      data: rows,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

