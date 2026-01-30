import pool from "../../../config/db.js";

// fetch all transactions
const userTransactions = async (req, res) => {
  try {
    const userId = req.user.id;
    const { rows } = await pool.query(`
      SELECT t.id, c.company_name, t.transaction_type, t.shares, t.price, t.total_amount, t.status, t.created_at
      FROM transactions t
      JOIN unlisted_company c ON c.id = t.company_id
      WHERE t.user_id=$1
      ORDER BY t.created_at DESC
    `, [userId]);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch transactions" });
  }
};

// buy shares
const buyShares = async (req, res) => {
  try {
    const userId = req.user.id;
    const { company_id, shares, price } = req.body;
    if (!company_id || !shares || !price) return res.status(400).json({ message: "All fields required" });

    const total_amount = shares * price;

    await pool.query(`
      INSERT INTO transactions(user_id, company_id, transaction_type, shares, price, total_amount, status, created_at)
      VALUES($1,$2,'BUY',$3,$4,$5,'PENDING',NOW())
    `, [userId, company_id, shares, price, total_amount]);

    res.json({ message: "Buy request submitted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to buy shares" });
  }
};

// sell shares
const sellShares = async (req, res) => {
  try {
    const userId = req.user.id;
    const { company_id, shares, price } = req.body;
    if (!company_id || !shares || !price) return res.status(400).json({ message: "All fields required" });

    const total_amount = shares * price;

    await pool.query(`
      INSERT INTO transactions(user_id, company_id, transaction_type, shares, price, total_amount, status, created_at)
      VALUES($1,$2,'SELL',$3,$4,$5,'PENDING',NOW())
    `, [userId, company_id, shares, price, total_amount]);

    res.json({ message: "Sell request submitted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to sell shares" });
  }
};

export { userTransactions, buyShares, sellShares };
