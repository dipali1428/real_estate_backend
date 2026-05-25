import pool from "../../../../config/db.js";

export const replyTicket = async (req, res) => {
  try {
    const { ticket_id } = req.params;
    const { message } = req.body;

    // ================= VALIDATION =================
    if (!message) {
      return res.status(400).json({
        success: false,
        message: "Message is required",
      });
    }

   await pool.query(
  `
  INSERT INTO tbl_ticket_messages
  (
    ticket_id,
    sender_type,
    sender_id,
    message
  )
  VALUES ($1,$2,$3,$4)
  `,
  [
    ticket_id,
    "admin",
    req.user.id,
    message
  ]
);

    // ================= ONLY UPDATE TIME =================
    await pool.query(
      `
      UPDATE tbl_cus_support_tickets
      SET updated_at = CURRENT_TIMESTAMP
      WHERE ticket_id = $1
      `,
      [ticket_id]
    );

    return res.status(200).json({
      success: true,
      message: "Reply sent successfully",
    });

  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: "Failed to send reply",
    });
  }
};;