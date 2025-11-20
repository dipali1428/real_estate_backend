import pool from "../config/db.js"; // adjust your DB connection import

export const contactUs = async (req, res) => {
  try {
    const { name, email, phone, message } = req.body;

    if (!name || !email || !phone || !message) {
      return res.status(400).json({ message: "All fields are required." });
    }

    const query = `
      INSERT INTO tbl_contactus (name, email, phone, message)
      VALUES ($1, $2, $3, $4)
      RETURNING enquiry_id, entry_time
    `;
    console.log("🔥 Running query:", query);
    const values = [name, email, phone, message];
    const { rows } = await pool.query(query, values);

    res.status(201).json({
      message: "Enquiry submitted successfully!",
      enquiry_id: rows[0].enquiry_id,
      entry_time: rows[0].entry_time,
    });
  } catch (error) {
    console.error("Contact submission error:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};
