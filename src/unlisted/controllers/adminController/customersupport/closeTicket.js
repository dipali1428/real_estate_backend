import pool from "../../../../config/db.js";

export const closeTicket = async (req, res) => {
  try {

    const { ticket_id } = req.params;

    // ================= CLOSE TICKET =================
    const result = await pool.query(
      `
      UPDATE tbl_cus_support_tickets
      SET
        status = 'CLOSED',
        closed_at = NOW(),
        updated_at = NOW()
      WHERE ticket_id = $1
      RETURNING *
      `,
      [ticket_id]
    );

    // ================= NOT FOUND =================
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found"
      });
    }

    // ================= RESPONSE =================
    return res.status(200).json({
      success: true,
      message: "Ticket closed successfully",
      data: result.rows[0]
    });

  } catch (error) {

    console.error("Close Ticket Error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message
    });
  }
};