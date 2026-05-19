import pool from "../../../../config/db.js";


export const assignTicket = async (req, res) => {
  try {
    const {
      ticket_id,
      admin_id
    } = req.body;

    const result = await pool.query(
      `
      UPDATE tbl_support_tickets
      SET
        assigned_admin_id = $1,
        status = 'IN_PROGRESS',
        updated_at = NOW()
      WHERE ticket_number = $2
      RETURNING *
      `,
      [admin_id, ticket_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Ticket assigned successfully",
      data: result.rows[0]
    });

  } catch (error) {
    console.error("Assign Ticket Error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};