import pool from "../../../../config/db.js";

export const getAllTickets = async (req, res) => {
  try {
    const { status, severity, search } = req.query;

    let query = `
      SELECT
        t.id,
        t.ticket_id,
        t.category,
        t.product_type,
        t.reference_id,
        t.issue_type,
        t.subject,
        t.description,
        t.status,
        t.severity,
        t.created_at,
        t.updated_at,

        u.id AS customer_id,
        u.name AS customer_name,
        u.email AS customer_email,
        u.mobile AS customer_mobile

      FROM tbl_cus_support_tickets t

      LEFT JOIN tbl_registeredusers u
        ON u.id = t.customer_id

      WHERE 1 = 1
    `;

    const values = [];
    let index = 1;

    // Status Filter
    if (status) {
      query += ` AND t.status = $${index}`;
      values.push(status);
      index++;
    }

    // Severity Filter
    if (severity) {
      query += ` AND t.severity = $${index}`;
      values.push(severity);
      index++;
    }

    // Search Filter
    if (search) {
      query += `
        AND (
          t.ticket_id ILIKE $${index}
          OR t.subject ILIKE $${index}
          OR t.category ILIKE $${index}
          OR t.product_type ILIKE $${index}
          OR u.name ILIKE $${index}
          OR u.email ILIKE $${index}
        )
      `;
      values.push(`%${search}%`);
      index++;
    }

    // Order By Latest
    query += `
      ORDER BY t.created_at DESC
    `;

    const result = await pool.query(query, values);

    return res.status(200).json({
      success: true,
      count: result.rows.length,
      data: result.rows,
    });

  } catch (error) {
    console.error("Get All Tickets Error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};