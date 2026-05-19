import pool from "../../../../config/db.js";

export const getTicketDetails = async (req, res) => {
  try {
    const { ticket_id } = req.params;
    const result = await pool.query(
      `
      SELECT *
      FROM tbl_cus_support_tickets
      WHERE ticket_id = $1
      `,
      [ticket_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: result.rows[0],
    });

  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};;