import pool from "../../../../config/db.js";

export const getTicketStats = async (req, res) => {
  try {

    const result = await pool.query(
      `
      SELECT
        COUNT(*)::INT AS total_tickets,

        COUNT(*) FILTER (
          WHERE status = 'OPEN'
        )::INT AS open_tickets,

        COUNT(*) FILTER (
          WHERE status = 'IN_PROGRESS'
        )::INT AS in_progress_tickets,

        COUNT(*) FILTER (
          WHERE status = 'RESOLVED'
        )::INT AS resolved_tickets,

        COUNT(*) FILTER (
          WHERE status = 'CLOSED'
        )::INT AS closed_tickets

      FROM tbl_cus_support_tickets
      `
    );

    return res.status(200).json({
      success: true,
      data: result.rows[0]
    });

  } catch (error) {

    console.error("Get Ticket Stats Error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message
    });
  }
};