import pool from "../../../../config/db.js";

export const getTicketDetails = async (req, res) => {
  try {
    const { ticket_id } = req.params;

    // ================= GET TICKET =================
    const ticketResult = await pool.query(
      `
      SELECT *
      FROM tbl_cus_support_tickets
      WHERE ticket_id = $1
      `,
      [ticket_id]
    );

    if (ticketResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }

    // ================= GET CHAT =================
    const messagesResult = await pool.query(
      `
      SELECT
        id,
        ticket_id,
        sender_type,
        sender_id,
        message,
        created_at
      FROM tbl_ticket_messages
      WHERE ticket_id = $1
      ORDER BY created_at ASC
      `,
      [ticket_id]
    );

    return res.status(200).json({
      success: true,
      data: {
        ticket: ticketResult.rows[0],
        messages: messagesResult.rows,
      },
    });

  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};