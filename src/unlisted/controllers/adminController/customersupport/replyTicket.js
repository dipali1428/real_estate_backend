import pool from "../../../../config/db.js";

export const replyTicket = async (req, res) => {
  try {
    const { ticket_id } = req.params;
    const { reply_message, status } = req.body;

    // ================= VALIDATION =================
    if (!ticket_id) {
      return res.status(400).json({
        success: false,
        message: "Ticket ID is required",
      });
    }

    if (!reply_message) {
      return res.status(400).json({
        success: false,
        message: "Reply message is required",
      });
    }

    // ================= CHECK TICKET =================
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

    const ticket = ticketResult.rows[0];

    // ================= CREATE REPLY TABLE IF NOT EXISTS =================
    await pool.query(`
      CREATE TABLE IF NOT EXISTS tbl_cus_support_ticket_replies (
        id BIGSERIAL PRIMARY KEY,
        ticket_id VARCHAR(30) NOT NULL,
        admin_reply TEXT NOT NULL,
        replied_by BIGINT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // ================= INSERT REPLY =================
    await pool.query(
      `
      INSERT INTO tbl_cus_support_ticket_replies (
        ticket_id,
        admin_reply,
        replied_by
      )
      VALUES ($1, $2, $3)
      `,
      [
        ticket.ticket_id,
        reply_message,
        req.user?.id || null,
      ]
    );

    // ================= UPDATE TICKET STATUS =================
    const updatedTicket = await pool.query(
      `
      UPDATE tbl_cus_support_tickets
      SET
        status = $1,
        updated_at = CURRENT_TIMESTAMP
      WHERE ticket_id = $2
      RETURNING *
      `,
      [
        status || "Resolved",
        ticket_id,
      ]
    );

    // ================= RESPONSE =================
    return res.status(200).json({
      success: true,
      message: "Reply added successfully",
      data: updatedTicket.rows[0],
    });

  } catch (error) {
    console.error("Reply Ticket Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to reply ticket",
    });
  }
};