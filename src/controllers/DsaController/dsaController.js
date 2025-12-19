import pool from "../../config/db.js";

// 🔹 GET PROFILE
export const getProfile = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId)
      return res.status(400).json({ message: "User ID missing in token." });

    const query = `
      SELECT id, adv_id, name, email, mobile, pan, city, head, category, date_joined
      FROM tbl_registeredusers
      WHERE id = $1
      LIMIT 1;
    `;
    const { rows } = await pool.query(query, [userId]);

    if (rows.length === 0)
      return res.status(404).json({ message: "User not found." });

    return res.status(200).json({
      message: "Profile fetched successfully.",
      user: rows[0],
    });
  } catch (err) {
    console.error("Profile Error:", err);
    return res.status(500).json({ message: "Internal server error." });
  }
};

// 🔹 UPDATE PROFILE
export const updateProfile = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { email, mobile, head, category, password } = req.body;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized. User not found." });
    }

    // Fetch existing user
    const { rows: users } = await pool.query(
      "SELECT * FROM tbl_registeredusers WHERE id = $1",
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({ message: "User not found." });
    }

    // 🧩 Duplicate checks (excluding self)
    if (email) {
      const emailCheck = await pool.query(
        "SELECT id FROM tbl_registeredusers WHERE email = $1 AND id != $2",
        [email, userId]
      );
      if (emailCheck.rows.length > 0)
        return res.status(400).json({ message: "Email already registered." });
    }

    if (mobile) {
      const mobileCheck = await pool.query(
        "SELECT id FROM tbl_registeredusers WHERE mobile = $1 AND id != $2",
        [mobile, userId]
      );
      if (mobileCheck.rows.length > 0)
        return res
          .status(400)
          .json({ message: "Mobile number already registered." });
    }

    // 🧩 Prepare update fields
    const updates = [];
    const values = [];
    let idx = 1;

    if (email) {
      updates.push(`email = $${idx++}`);
      values.push(email);
    }
    if (mobile) {
      updates.push(`mobile = $${idx++}`);
      values.push(mobile);
    }
    if (head) {
      updates.push(`head = $${idx++}`);
      values.push(head);
    }
    if (category) {
      updates.push(`category = $${idx++}`);
      values.push(category);
    }
    if (password) {
      const hashed = await bcrypt.hash(password, 10);
      updates.push(`password = $${idx++}`);
      values.push(hashed);
    }

    if (updates.length === 0) {
      return res.status(400).json({ message: "No fields to update." });
    }

    // 🧩 Execute update
    const query = `
      UPDATE tbl_registeredusers
      SET ${updates.join(", ")}, updated_at = NOW()
      WHERE id = $${idx}
      RETURNING id, adv_id, name, email, mobile, head, category, city, pan;
    `;
    values.push(userId);

    const { rows } = await pool.query(query, values);

    return res.status(200).json({
      message: "Profile updated successfully.",
      user: rows[0],
    });
  } catch (err) {
    console.error("Update Profile Error:", err);
    return res.status(500).json({ message: "Internal server error." });
  }
};

// 🔹 GET SUBMITTED REFERRAL LEADS (DSA ONLY)
export const getLeads = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized. User not found." });
    }

    const query = `
      SELECT
        rl.id,
        rl.ref_id,
        rl.lead_name,
        rl.contact_number,
        rl.email,
        rl.department,
        rl.sub_category,
        rl.notes,
        rl.status,
        rl.created_at
      FROM tbl_referral_leads rl
      WHERE rl.dsa_id = $1
      ORDER BY rl.created_at DESC
    `;

    const { rows } = await pool.query(query, [userId]);

    return res.status(200).json({
      success: true,
      count: rows.length,
      data: rows,
    });
  } catch (error) {
    console.error("Error fetching referral leads:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching referral leads",
    });
  }
};

// 🔹 CREATE REFERRAL LEADS
export const createReferralLead = async (req, res) => {
  try {
    const dsaId = req.user?.id;
    const userRole = req.user?.role;

    if (!dsaId || userRole !== "DSA") {
      return res.status(403).json({
        success: false,
        message: "Only DSA can create referral leads",
      });
    }

    const {
      lead_name,
      contact_number,
      email,
      department,
      sub_category,
      notes,
    } = req.body;

    if (
      !lead_name ||
      !contact_number ||
      !email ||
      !department ||
      !sub_category
    ) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields",
      });
    }

    // 1️⃣ Fetch DSA → RM mapping
    const dsaRes = await pool.query(
      `SELECT referred_by_rm FROM tbl_registeredusers WHERE id = $1`,
      [dsaId]
    );

    // referred_by_rm = Lead Manager ID
    const rmId = dsaRes.rows[0]?.referred_by_rm || null;

    if (!rmId) {
      return res.status(400).json({
        success: false,
        message: "DSA is not mapped to any RM",
      });
    }

    // 2️⃣ Always assign to original RM
    // (Product mismatch handled by RM later)
    await pool.query(
      `
      INSERT INTO tbl_referral_leads
      (
        dsa_id,
        rm_id,
        department,
        sub_category,
        lead_name,
        contact_number,
        email,
        notes
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
      `,
      [
        dsaId,
        rmId,
        department,
        sub_category,
        lead_name,
        contact_number,
        email || null,
        notes || null,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Referral lead created successfully",
    });
  } catch (error) {
    console.error("Referral Lead Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
