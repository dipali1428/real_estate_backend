import pool from "../../config/db.js";
import bcrypt from "bcrypt";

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

// 🔹 CREATE REFERRAL LEAD (DSA ONLY)
export const createReferralLead = async (req, res) => {
  try {
    const dsaId = req.user?.id;
    const role = req.user?.role;

    if (!dsaId || role !== "DSA") {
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

    if (!lead_name || !contact_number || !department || !sub_category) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields",
      });
    }

    // 1️⃣ Get DSA referral RM (if any)
    const dsaRes = await pool.query(
      `SELECT referred_by_rm FROM tbl_registeredusers WHERE id = $1`,
      [dsaId]
    );

    const referralRMId = dsaRes.rows[0]?.referred_by_rm || null;

    // 2️⃣ Auto-assign RM (PRIMARY FIX)
    const rmRes = await pool.query(
      `
    SELECT id
    FROM tbl_registeredusers
    WHERE role = 'RM'
      AND (
        LOWER(department) = LOWER($1)
        OR LOWER(department) = LOWER(TRIM(TRAILING 's' FROM $1))
      )
      AND LOWER(sub_category) LIKE '%' || LOWER($2) || '%'
    ORDER BY id ASC
    LIMIT 1
  `,
      [department, sub_category]
    );

    const assignedRMId = rmRes.rows[0]?.id || null;

    if (!assignedRMId) {
      return res.status(400).json({
        success: false,
        message: "No RM available for selected department and category",
      });
    }

    // 3️⃣ Decide STATUS (🔥 IMPORTANT)
    let status = "INCOMING";

    if (referralRMId && referralRMId === assignedRMId) {
      status = "MY_REFERRAL";
    }

    // 3️⃣ OPTIONAL: Find Department Head (NO FAILURE)
    const deptHeadRes = await pool.query(
      `
      SELECT id
      FROM tbl_registeredusers
      WHERE role = 'DEPARTMENTHEAD'
        AND department = $1
      LIMIT 1
      `,
      [department]
    );

    const departmentHeadId = deptHeadRes.rows[0]?.id || null;

    // 4️⃣ Insert Referral Lead
    await pool.query(
      `
      INSERT INTO tbl_referral_leads
      (
        dsa_id,
        rm_id,
        assigned_rm_id,
        department_head_id,
        lead_name,
        contact_number,
        email,
        department,
        sub_category,
        notes,
        status
      )
      VALUES
      (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11
      )
      `,
      [
        dsaId,
        referralRMId, // original RM (referral ownership)
        assignedRMId, // working RM (execution)
        departmentHeadId, // optional visibility
        lead_name,
        contact_number,
        email || null,
        department,
        sub_category,
        notes || null,
        status,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Referral lead created successfully",
    });
  } catch (error) {
    console.error("Create Referral Lead Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// 🔹 GET ASSIGNED RM FOR DSA
export const getAssignedRMForDSA = async (req, res) => {
  try {
    const userId = req.user.id;
    const role = req.user.role;

    // 🔐 Only DSA can access this
    if (role !== "DSA") {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    const query = `
      SELECT
        rm.name,
        rm.mobile,
        rm.city,
        rm.department,
        rm.sub_category
      FROM tbl_registeredusers dsa
      LEFT JOIN tbl_registeredusers rm
        ON dsa.referred_by_rm = rm.id
      WHERE dsa.id = $1
        AND rm.role IN ('RM')
      LIMIT 1;
    `;

    const { rows } = await pool.query(query, [userId]);

    // 🟡 No RM assigned yet
    if (rows.length === 0) {
      return res.status(200).json({
        success: true,
        assigned: false,
        rm: null,
        message: "No RM assigned yet",
      });
    }

    return res.status(200).json({
      success: true,
      assigned: true,
      rm: rows[0],
    });
  } catch (error) {
    console.error("Get Assigned RM Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
