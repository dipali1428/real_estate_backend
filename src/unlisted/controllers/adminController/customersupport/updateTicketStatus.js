import pool from "../../../../config/db.js";

export const updateTicketStatus = async (req, res) => {
  try {

    const { ticket_id } = req.params;
    const { status } = req.body;

    const allowedStatuses = [
      "OPEN",
      "IN_PROGRESS",
      "WAITING_FOR_CUSTOMER",
      "RESOLVED",
      "CLOSED"
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status"
      });
    }

    const result = await pool.query(
      `
      UPDATE tbl_cus_support_tickets
      SET
        status = $1,
        updated_at = NOW()
      WHERE ticket_id = $2
      RETURNING *
      `,
      [status, ticket_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Ticket status updated successfully",
      data: result.rows[0]
    });

  } catch (error) {
    console.error("Update Ticket Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};