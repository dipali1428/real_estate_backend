import pool from "../../config/db.js";
import { getFinancialYear } from "../../utils/generateFinancialYear.js";
import { getSubCategoryPrefix } from "../../utils/generateFinancialYear.js";
import bcrypt from "bcrypt";
// import { s3 } from "../../config/s3.js";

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
export const getReferralLeads = async (req, res) => {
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

// 🔹 CREATE DETAIL LEAD
export const createDetailLead = async (req, res) => {
  try {
    const userId = req.user?.id;
    const role = req.user?.role;

    const {
      department,
      product_type,
      sub_category,
      client,
      meta = {},
      form_data,
    } = req.body;

    // 🔴 MINIMAL VALIDATION (DO NOT OVERVALIDATE)
    if (
      !department ||
      !product_type ||
      !sub_category ||
      !client?.name ||
      !client?.mobile ||
      !form_data
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid payload structure",
      });
    }

    // 1️⃣ Referral RM (DSA only)
    let referralRMId = null;
    if (role === "DSA") {
      const dsaRes = await pool.query(
        `SELECT referred_by_rm FROM tbl_registeredusers WHERE id = $1`,
        [userId]
      );
      referralRMId = dsaRes.rows[0]?.referred_by_rm || null;
    }

    // 2️⃣ Assign RM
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

    const assignedRMId = rmRes.rows[0]?.id;
    if (!assignedRMId) {
      return res.status(400).json({
        success: false,
        message: "No RM available",
      });
    }

    // 3️⃣ Status
    let status = "INCOMING_LEAD";
    if (referralRMId && referralRMId === assignedRMId) {
      status = "MY_DETAIL_LEAD";
    }

    // 4️⃣ Department Head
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

    // 5️⃣ Generate Lead ID
    const fy = getFinancialYear();
    const prefix = getSubCategoryPrefix(sub_category);
    const likePattern = `${prefix}/${fy}/%`;

    const seqRes = await pool.query(
      `
      SELECT COUNT(*) + 1 AS seq
      FROM tbl_detail_leads
      WHERE sub_category = $1 
        AND detail_lead_id LIKE $2
      `,
      [sub_category, likePattern]
    );

    const seq = String(seqRes.rows[0].seq).padStart(4, "0");
    const detailLeadId = `${prefix}/${fy}/${seq}`;

    // 6️⃣ INSERT (RAW DATA STORED AS-IS)
    const leadInsert = await pool.query(
      `INSERT INTO tbl_detail_leads(
    detail_lead_id,
    dsa_id,
    rm_id,
    assigned_rm_id,
    department_head_id,
    department,
    product_type,
    sub_category,
    lead_name,
    contact_number,
    email,
    status,
    is_self_login,
    form_data)
  VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
  RETURNING id`,
      [
        detailLeadId,
        role === "DSA" ? userId : null,
        referralRMId,
        assignedRMId,
        departmentHeadId,
        department,
        product_type,
        sub_category,
        client.name,
        client.mobile,
        client.email || null,
        status,
        meta.is_self_login ?? false,
        form_data,
      ]
    );
    const leadDbId = leadInsert.rows[0]?.id;

    if (!leadDbId) {
      throw new Error("Lead insert failed: leadDbId is null");
    }

    const rulesRes = await pool.query(
      `
    SELECT
      r.document_key,
      r.document_label,
      r.is_mandatory
    FROM tbl_detail_lead_document_rules r
    WHERE LOWER(r.department) = LOWER($1)
      AND LOWER(r.product_type) = LOWER($2)
      AND LOWER(r.sub_category) = LOWER($3)
      AND NOT EXISTS (
       SELECT 1
        FROM jsonb_each(r.conditions) c
        WHERE NOT (
          $4::jsonb -> c.key ?| ARRAY (
            SELECT jsonb_array_elements_text(c.value)
          )
        )
      )
    `,
      [department, product_type, sub_category, form_data]
    );

    for (const r of rulesRes.rows) {
      await pool.query(
        `INSERT INTO tbl_detail_lead_required_documents
        (detail_lead_db_id, document_key, document_label, is_mandatory)
        VALUES ($1,$2,$3,$4)
        ON CONFLICT (detail_lead_db_id, document_key) DO NOTHING`,
        [leadDbId, r.document_key, r.document_label, r.is_mandatory]
      );
    }

    return res.status(201).json({
      success: true,
      detail_lead_id: detailLeadId,
    });
  } catch (err) {
    console.error("Create Detail Lead Error:", err);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// 🔹 GET DETAIL LEADS
export const getDetailLeads = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized. User not found." });
    }

    const query = `
      SELECT
        dl.id,
        dl.detail_lead_id,
        dl.lead_name,
        dl.contact_number,
        dl.email,
        dl.is_self_login,
        dl.form_data,
        dl.department,
        dl.sub_category,
        dl.created_at
      FROM tbl_detail_leads  dl
      WHERE dl.dsa_id = $1
      ORDER BY dl.created_at DESC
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

// 🔹 GET CLIENT DETAILS FROM REFERRAL + DETAIL LEADS (DSA)
export const getClientDetails = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. User not found.",
      });
    }

    const query = `
      SELECT
        'REFERRAL LEAD' AS source,
        rl.ref_id AS lead_id,
        rl.lead_name,
        rl.contact_number,
        rl.email,
        rl.department,
        rl.sub_category,
        rl.created_at
      FROM tbl_referral_leads rl
      WHERE rl.dsa_id = $1

      UNION ALL

      SELECT
        'DETAIL LEAD' AS source,
        dl.detail_lead_id AS lead_id,
        dl.lead_name,
        dl.contact_number,
        dl.email,
        dl.department,
        dl.sub_category,
        dl.created_at
      FROM tbl_detail_leads dl
      WHERE dl.dsa_id = $1

      ORDER BY created_at DESC
    `;

    const { rows } = await pool.query(query, [userId]);

    return res.status(200).json({
      success: true,
      count: rows.length,
      data: rows,
    });
  } catch (error) {
    console.error("Error fetching client details:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching client details",
    });
  }
};

// 🔹 Upload Document API DSA
// export const uploadDetailLeadDocument = async (req, res) => {
//   try {
//     const userId = req.user.id;
//     const leadDbId = req.params.leadId;
//     const { document_key } = req.body;

//     if (!req.file || !document_key) {
//       return res.status(400).json({
//         success: false,
//         message: "File or document_key missing",
//       });
//     }

//     // 🔹 Get lead info
//     const leadRes = await pool.query(
//       `SELECT department FROM tbl_detail_leads WHERE id = $1`,
//       [leadDbId]
//     );

//     if (!leadRes.rows.length) {
//       return res
//         .status(404)
//         .json({ success: false, message: "Lead not found" });
//     }

//     const department = leadRes.rows[0].department;

//     // 🔹 Upload to S3 (compressed)
//     const { s3Key, s3Url } = await compressAndUploadToS3(req.file, {
//       userId,
//       leadId: leadDbId,
//       department,
//       document_key,
//     });

//     // 🔹 Save document
//     await pool.query(
//       `
//       INSERT INTO tbl_detail_lead_documents
//       (detail_lead_id, document_key, file_url)
//       VALUES ($1,$2,$3)
//       `,
//       [leadDbId, document_key, s3Key]
//     );

//     // 🔹 Mark as uploaded
//     await pool.query(
//       `
//       UPDATE tbl_detail_lead_required_documents
//       SET uploaded = true
//       WHERE detail_lead_db_id = $1 AND document_key = $2
//       `,
//       [leadDbId, document_key]
//     );

//     return res.json({
//       success: true,
//       message: "Document uploaded successfully",
//     });
//   } catch (err) {
//     console.error("Upload Document Error:", err);
//     return res.status(500).json({
//       success: false,
//       message: "Internal server error",
//     });
//   }
// };

// export const getSignedUrl = async (req, res) => {
//   try {
//     const { documentId } = req.params;

//     // 1️⃣ Get S3 key from DB
//     const docRes = await pool.query(
//       `
//       SELECT file_url
//       FROM tbl_detail_lead_documents
//       WHERE id = $1
//       `,
//       [documentId]
//     );

//     if (!docRes.rows.length) {
//       return res.status(404).json({
//         success: false,
//         message: "Document not found",
//       });
//     }

//     const s3Key = docRes.rows[0].file_url;

//     // 2️⃣ Generate signed URL
//     const url = s3.getSignedUrl("getObject", {
//       Bucket: process.env.S3_BUCKET_NAME,
//       Key: s3Key,
//       Expires: 300, // 5 minutes
//     });

//     return res.json({
//       success: true,
//       url,
//     });
//   } catch (err) {
//     console.error("Signed URL Error:", err);
//     return res.status(500).json({
//       success: false,
//       message: "Failed to generate download link",
//     });
//   }
// };

//🔹 Fetch Pending & Uploaded Documents API
export const getAllDocuments = async (req, res) => {
  const leadDbId = req.params.leadId;

  const pending = await pool.query(
    `SELECT document_key, document_label FROM tbl_detail_lead_required_documents
     WHERE detail_lead_db_id = $1 AND uploaded = false`,
    [leadDbId]
  );

  const uploaded = await pool.query(
    `SELECT document_key, document_label, file_url, uploaded_at
     FROM tbl_detail_lead_documents WHERE detail_lead_id = $1`,
    [leadDbId]
  );

  res.json({
    success: true,
    pending: pending.rows,
    uploaded: uploaded.rows,
  });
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
