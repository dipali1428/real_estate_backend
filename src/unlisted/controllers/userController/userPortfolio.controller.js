import pool from '../../../config/db.js';

const userPortfolio = async (req, res) => {
  try {
    const userId = req.user.id;

    const query = `
  SELECT
    s.id AS share_id,
    s.shares_name AS company_name,
    SUM(
      CASE 
        WHEN t.type = 'BUY' THEN t.quantity
        WHEN t.type = 'SELL' THEN -t.quantity
      END
    ) AS total_quantity,
    s.price,
    SUM(
      CASE 
        WHEN t.type = 'BUY' THEN t.quantity * s.price
        WHEN t.type = 'SELL' THEN -t.quantity * s.price
      END
    ) AS invested_value
  FROM tbl_unlisted_transactions t
  JOIN tbl_shares s ON t.share_id = s.id
  WHERE t.user_id = $1 AND t.status = 'APPROVED'
  GROUP BY s.id, s.shares_name, s.price
  HAVING SUM(
    CASE 
      WHEN t.type = 'BUY' THEN t.quantity
      WHEN t.type = 'SELL' THEN -t.quantity
    END
  ) > 0
  ORDER BY invested_value DESC;
`;

    const {rows} = await pool.query (query, [userId]);
    res.status (200).json ({success: true, data: rows});
  } catch (error) {
    console.error ('User portfolio error:', error);
    res
      .status (500)
      .json ({success: false, message: 'Failed to fetch portfolio'});
  }
};

export default userPortfolio;


