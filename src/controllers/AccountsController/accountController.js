import pool from "../../config/db.js"

// 🔹 GET DEPARTMENT HEAD PROFILE
export const getAccountsProfile = async (req, res) => {
  try {
    const userId = req.user?.id;
    const userRole = req.user?.role;

    // 🔐 Role check
    if (!userRole || userRole !== "ACCOUNTS") {
      return res.status(403).json({
        success: false,
        message: "Access denied.",
      });
    }

    const query = `
        SELECT 
          name,
          email,
          mobile,
          role,
          department,
          sub_category,
          city,
          date_joined,
          updated_at
        FROM tbl_registeredusers
        WHERE id = $1 AND role = 'ACCOUNTS'
        LIMIT 1;
      `;

    const { rows } = await pool.query(query, [userId]);

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Department Head profile not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile fetched successfully.",
      user: rows[0],
    });
  } catch (error) {
    console.error("Department Head Profile Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};

// 🔹 GET DSA KYC DATA WITH PAGINATION + SEARCH
export const getDSAKYCStatus = async (req, res) => {
  try {

    let { page = 1, limit = 10, search = "" } = req.query;

    page = Number(page);
    limit = Number(limit);

    // 🛡️ Safety
    if (limit > 100) limit = 100;
    if (limit < 1) limit = 10;
    if (page < 1) page = 1;

    const offset = (page - 1) * limit;

    let values = [];
    let whereClause = `WHERE u.role = 'DSA' AND k.kyc_completed = true`;

    // ✅ Search filter
    if (search && search.trim() !== "") {
      values.push(`%${search}%`);

      whereClause += `
        AND (
          u.name ILIKE $1 OR 
          u.adv_id ILIKE $1
        )
      `;
    }

    // ✅ Data query
    const dataQuery = `
      SELECT 
        u.id,
        u.adv_id,
        u.name,

        u.pan,
        u.pan_verified,
        u.email,
        u.email_verified,

        k.bank_name,
        k.bank_account_number,
        k.ifsc_code,
        k.bank_verified,

        k.aadhaar_number,
        k.aadhaar_verified,

        k.gst_number,
        k.gst_verified,

        k.phone_number,
        k.phone_verified,
        
        k.pan_aadhaar_linked,
        k.kyc_completed

      FROM tbl_registeredusers u
      INNER JOIN tbl_dsa_kyc k 
        ON u.id = k.user_id

      ${whereClause}

      ORDER BY u.id DESC
      LIMIT $${values.length + 1}
      OFFSET $${values.length + 2}
    `;

    values.push(limit, offset);

    const result = await pool.query(dataQuery, values);

    // ✅ Count query
    const countQuery = `
      SELECT COUNT(*) 
      FROM tbl_registeredusers u
      INNER JOIN tbl_dsa_kyc k 
      ON u.id = k.user_id
        ${whereClause}
    `;

    const countValues = search && search.trim() !== ""
      ? [`%${search}%`]
      : [];

    const countResult = await pool.query(countQuery, countValues);

    const total = Number(countResult.rows[0].count);

    return res.status(200).json({
      success: true,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      data: result.rows,
    });

  } catch (error) {
    console.error("Get DSA KYC Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch DSA KYC data",
    });
  }
};

// 🔹 GET COMPLETED DETAIL LEADS (ACCOUNTS ONLY)
export const getCompletedDetailLeads = async (req, res) => {
  try {
    const userRole = req.user?.role;
    if (userRole !== "ACCOUNTS") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Accounts only.",
      });
    }

    let { page = 1, limit = 20, search = "" } = req.query;
    page = Number(page);
    limit = Number(limit);
    if (Number.isNaN(page) || page < 1) page = 1;
    if (Number.isNaN(limit) || limit < 1) limit = 20;
    if (limit > 100) limit = 100;

    const offset = (page - 1) * limit;
    const values = [];
    let whereClause = `WHERE dl.lead_status = 'COMPLETED'`;

    if (search && search.trim() !== "") {
      const searchTerm = `%${search.trim()}%`;
      values.push(searchTerm);
      whereClause += `
        AND (
          dl.lead_name ILIKE $${values.length} OR
          dl.contact_number ILIKE $${values.length} OR
          dl.email ILIKE $${values.length} OR
          dl.detail_lead_id ILIKE $${values.length}
        )`;
    }

    const query = `
      SELECT
        dl.id,
        dl.detail_lead_id,
        dl.lead_name,
        dl.contact_number,
        dl.email,
        dl.department,
        dl.sub_category,
        dl.product_type,
        dl.disbursement_amount,
        dl.gross_payout_amount,
        dl.gst_amount,
        dl.tds_amount,
        dl.net_payout_amount,
        dl.payout_date,
        dl.payout_id,
        dl.payment_mode,
        dl.transaction_reference_no,
        dl.invoice_number,
        dl.invoice_date,
        dl.policy_number,
        dl.lead_status,
        dl.final_lead_confirm_status,
        dl.created_at,
        
        -- DSA INFO
        dsa.id AS dsa_id,
        dsa.name AS dsa_name,
        dsa.adv_id AS dsa_adv_id,
        dsa.email AS dsa_email,
        dsa.mobile AS dsa_mobile,
        
        -- DSA BANK DETAILS
        -- kyc.bank_name,
        -- kyc.bank_account_number,
        -- kyc.ifsc_code,
        kyc.bank_verified,
        kyc.kyc_completed,
        
        -- AGREEMENT STATUS
        (
          SELECT a.id
          FROM tbl_dsa_agreements a
          WHERE a.user_id = dl.dsa_id
          ORDER BY a.created_at DESC, a.id DESC
          LIMIT 1
        ) AS agreement_id,
        (
          SELECT a.status
          FROM tbl_dsa_agreements a
          WHERE a.user_id = dl.dsa_id
          ORDER BY a.created_at DESC, a.id DESC
          LIMIT 1
        ) AS agreement_status,
        
        -- ASSIGNED RM INFO
        arm.id AS assigned_rm_id,
        arm.name AS assigned_rm_name,
        arm.email AS assigned_rm_email,
        arm.mobile AS assigned_rm_mobile
      FROM tbl_detail_leads dl
      LEFT JOIN tbl_registeredusers dsa ON dsa.id = dl.dsa_id
      LEFT JOIN tbl_dsa_kyc kyc ON kyc.user_id = dl.dsa_id
      LEFT JOIN tbl_registeredusers arm ON arm.id = dl.assigned_rm_id
      ${whereClause}
      ORDER BY dl.created_at DESC
      LIMIT $${values.length + 1}
      OFFSET $${values.length + 2}
    `;

    values.push(limit, offset);
    const result = await pool.query(query, values);

    const countQuery = `
      SELECT COUNT(*) AS total
      FROM tbl_detail_leads dl
      ${whereClause}
    `;
    const countResult = await pool.query(countQuery, values.slice(0, values.length - 2));
    const total = Number(countResult.rows[0]?.total || 0);

    return res.status(200).json({
      success: true,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      data: result.rows,
    });
  } catch (error) {
    console.error("Get Completed Detail Leads For Account Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching completed detail leads.",
    });
  }
};

// 🔹 GET COMPLETED REFERRAL LEADS (ACCOUNTS ONLY)
export const getCompletedReferralLeads = async (req, res) => {
  try {

    let { page = 1, limit = 20, search = "" } = req.query;
    page = Number(page);
    limit = Number(limit);
    if (Number.isNaN(page) || page < 1) page = 1;
    if (Number.isNaN(limit) || limit < 1) limit = 20;
    if (limit > 100) limit = 100;

    const offset = (page - 1) * limit;
    const values = [];
    let whereClause = `WHERE rl.referral_lead_status = 'COMPLETED'`;

    if (search && search.trim() !== "") {
      const searchTerm = `%${search.trim()}%`;
      values.push(searchTerm);
      whereClause += `
        AND (
          rl.lead_name ILIKE $${values.length} OR
          rl.contact_number ILIKE $${values.length} OR
          rl.email ILIKE $${values.length} OR
          rl.ref_id ILIKE $${values.length}
        )`;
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
        rl.rejection_note,
        rl.referral_lead_status,
        rl.final_lead_confirm_status,
        rl.created_at,
        
        -- DSA INFO
        dsa.id AS dsa_id,
        dsa.name AS dsa_name,
        dsa.adv_id AS dsa_adv_id,
        dsa.email AS dsa_email,
        dsa.mobile AS dsa_mobile,
        
        -- DSA BANK DETAILS
        kyc.bank_name,
        kyc.bank_account_number,
        kyc.ifsc_code,
        kyc.bank_verified,
        kyc.kyc_completed,
        
        -- AGREEMENT STATUS
        (
          SELECT a.id
          FROM tbl_dsa_agreements a
          WHERE a.user_id = rl.dsa_id
          ORDER BY a.created_at DESC, a.id DESC
          LIMIT 1
        ) AS agreement_id,
        (
          SELECT a.status
          FROM tbl_dsa_agreements a
          WHERE a.user_id = rl.dsa_id
          ORDER BY a.created_at DESC, a.id DESC
          LIMIT 1
        ) AS agreement_status,
        
        -- ASSIGNED RM INFO
        arm.id AS assigned_rm_id,
        arm.name AS assigned_rm_name,
        arm.email AS assigned_rm_email,
        arm.mobile AS assigned_rm_mobile
      FROM tbl_referral_leads rl
      LEFT JOIN tbl_registeredusers dsa ON dsa.id = rl.dsa_id
      LEFT JOIN tbl_dsa_kyc kyc ON kyc.user_id = rl.dsa_id
      LEFT JOIN tbl_registeredusers arm ON arm.id = rl.assigned_rm_id
      ${whereClause}
      ORDER BY rl.created_at DESC
      LIMIT $${values.length + 1}
      OFFSET $${values.length + 2}
    `;

    values.push(limit, offset);
    const result = await pool.query(query, values);

    const countQuery = `
      SELECT COUNT(*) AS total
      FROM tbl_referral_leads rl
      ${whereClause}
    `;
    const countResult = await pool.query(countQuery, values.slice(0, values.length - 2));
    const total = Number(countResult.rows[0]?.total || 0);

    return res.status(200).json({
      success: true,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      data: result.rows,
    });
  } catch (error) {
    console.error("Get Completed Referral Leads For Account Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching completed referral leads.",
    });
  }
};

// 🔹 UPDATE final_lead_confirm_status STATUS FOR DETAIL LEAD (ACCOUNTS ONLY)
export const updateDetailLeadConfirmStatus = async (req, res) => {
  try {
    const userRole = req.user?.role;

    if (userRole !== "ACCOUNTS") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Accounts only.",
      });
    }

    const { leadId } = req.params;
    const { final_lead_confirm_status } = req.body;

    if (typeof final_lead_confirm_status !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Final Confirm Status must be a boolean value.",
      });
    }

    // Check if lead exists and is completed
    const checkQuery = `
      SELECT id, lead_status, final_lead_confirm_status
      FROM tbl_detail_leads
      WHERE id = $1 AND lead_status = 'COMPLETED'
    `;
    const checkResult = await pool.query(checkQuery, [leadId]);

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Completed detail lead not found.",
      });
    }

    // Update the final_lead_confirm_status status
    const updateQuery = `
      UPDATE tbl_detail_leads
      SET final_lead_confirm_status = $1
      WHERE id = $2
      RETURNING id, detail_lead_id, lead_name, final_lead_confirm_status
    `;
    const updateResult = await pool.query(updateQuery, [final_lead_confirm_status, leadId]);

    return res.status(200).json({
      success: true,
      message: `Lead confirmation status updated to ${final_lead_confirm_status ? 'confirmed' : 'unconfirmed'}.`,
      data: updateResult.rows[0],
    });
  } catch (error) {
    console.error("Update Detail Lead Confirm Status Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while updating lead confirmation status.",
    });
  }
};

// 🔹 UPDATE final_lead_confirm_status STATUS FOR REFERRAL LEAD (ACCOUNTS ONLY)
export const updateReferralLeadConfirmStatus = async (req, res) => {
  try {
    const userRole = req.user?.role;

    if (userRole !== "ACCOUNTS") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Accounts only.",
      });
    }

    const { leadId } = req.params;
    const { final_lead_confirm_status } = req.body;

    if (typeof final_lead_confirm_status !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Final Confirm Lead Status must be a boolean value.",
      });
    }

    // Check if lead exists and is completed
    const checkQuery = `
      SELECT id, referral_lead_status, final_lead_confirm_status
      FROM tbl_referral_leads
      WHERE id = $1 AND referral_lead_status = 'COMPLETED'
    `;
    const checkResult = await pool.query(checkQuery, [leadId]);

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Completed referral lead not found.",
      });
    }

    // Update the final_lead_confirm_status status
    const updateQuery = `
      UPDATE tbl_referral_leads
      SET final_lead_confirm_status = $1
      WHERE id = $2
      RETURNING id, ref_id, lead_name, final_lead_confirm_status
    `;
    const updateResult = await pool.query(updateQuery, [final_lead_confirm_status, leadId]);

    return res.status(200).json({
      success: true,
      message: `Lead confirmation status updated to ${final_lead_confirm_status ? 'confirmed' : 'unconfirmed'}.`,
      data: updateResult.rows[0],
    });
  } catch (error) {
    console.error("Update Referral Lead Confirm Status Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while updating lead confirmation status.",
    });
  }
};