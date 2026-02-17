import pool from "../../../config/db.js";

const getAllCompanies = async (req, res) => {
  try {
    const companyQuery = `
      SELECT
        c.id,
        c.name,
        s.id AS share_id,
        s.price,
        s.min_lot_size,
        s.quantity,
        s.depository
      FROM unlisted_companies c
      JOIN tbl_registeredusers s ON c.id = s.company_id
      WHERE s.quantity > 0
      ORDER BY c.name ASC
    `;
 
    const { rows } = await pool.query(companyQuery);

    res.status(200).json({
      success: true,
      data: rows,
    });
  } catch (error) {
    console.error("User companies error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch companies",
    });
  }
};

export default getAllCompanies;
