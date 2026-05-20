import axios from "axios";
import crypto from "crypto";
import pool from "../../config/db.js";
import { s3 } from "../../config/s3.js";
import razorpay from "../../config/razorpay.js";

import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import { Resend } from "resend";
import { getFinancialYear } from "../../utils/generateFinancialYear.js";
import { getSubCategoryPrefix } from "../../utils/generateFinancialYear.js";
import { generateReferralCode } from "../../utils/referral.js";
// import { sendPushToUser } from "../../services/notificationService.js"

const otpStore = new Map();
const resend = new Resend(process.env.RESEND_API_KEY);

import { compressAndUploadToS3, uploadProfileImageToS3 } from "../../middleware/uploadAndCompress.js";
import { getSandboxToken } from "../../services/sandboxAuth.js";

// 🔹 GET PROFILE
export const getProfile = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId)
      return res.status(400).json({ message: "User ID missing in token." });

    const query = `
      SELECT id, adv_id, name, email, mobile, pan, pan_verified, email_verified, state, city, head, category, date_joined , entity_type, referral_code, firm_type, pan_dob
      FROM tbl_registeredusers
      WHERE id = $1
      LIMIT 1;`;

    const partnershipfirm = `
      SELECT * FROM tbl_partnership_partners WHERE user_id = $1`;

    const query2 = `SELECT * FROM tbl_dsa_kyc WHERE user_id = $1`;
    const query3 = `SELECT status, payment_method FROM tbl_dsa_agreements WHERE user_id = $1 ORDER BY id DESC LIMIT 1`;

    const { rows } = await pool.query(query, [userId]);
    const kycDetails = await pool.query(query2, [userId]);
    const agreementStatus = await pool.query(query3, [userId]);
    const partnershipdata = await pool.query(partnershipfirm, [userId]);

    if (rows.length === 0)
      return res.status(404).json({ message: "User not found." });

    return res.status(200).json({
      message: "Profile fetched successfully.",
      user: rows[0],
      kycDetails: kycDetails.rows[0] || null,
      agreementStatus: agreementStatus.rows[0]?.status || null,
      paymentMethod: agreementStatus.rows[0]?.payment_method || null,
      firmdata: partnershipdata.rows || null,
    });
  } catch (err) {
    console.error("Profile Error:", err);
    return res.status(500).json({ message: "Internal server error." });
  }
};

// 🔹 GET KYC Status Profile
export const getKycStatus = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId)
      return res.status(400).json({ message: "User ID missing in token." });

    const kycStatus = `SELECT kyc_completed FROM tbl_dsa_kyc WHERE user_id = $1`;
    const userDetail = `SELECT name, email FROM tbl_registeredusers WHERE id = $1`;
    const agreementDetail = `SELECT status, external_uuid FROM tbl_dsa_agreements WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1`;

    const userDetails = await pool.query(userDetail, [userId]);
    const { rows } = await pool.query(kycStatus, [userId]);
    const agreementStatus = await pool.query(agreementDetail, [userId]);

    if (userDetails.rows.length === 0 || rows.length === 0)
      return res.status(404).json({ message: "User not found." });

    const { name, email } = userDetails.rows[0];
    const activeAgreement = agreementStatus.rows.find(row => row.payment_method !== null) || agreementStatus.rows[0];

    return res.status(200).json({
      message: "KYC status fetched successfully.",
      kycStatus: rows[0].kyc_completed,
      name: name,
      email: email,
      agreementStatus: agreementStatus.rows[0]?.status || null,
      request_uuid: agreementStatus.rows[0]?.external_uuid || null,
    });
  } catch (err) {
    console.error("KYC Status Error:", err);
    return res.status(500).json({ message: "Internal server error." });
  }
};

// 🔹 UPDATE PROFILE IMAGE
export const updateProfileImage = async (req, res) => {
  try {
    const userId = req.user.id;
    const file = req.file;

    if (!file)
      return res.status(400).json({ message: "Profile image required" });

    const { key, url } = await uploadProfileImageToS3(file, userId);

    await pool.query(
      `
      INSERT INTO tbl_dsa_kyc (user_id, profile_image_key, profile_image_url)
      VALUES ($1, $2, $3)
      ON CONFLICT (user_id)
      DO UPDATE SET
        profile_image_key = EXCLUDED.profile_image_key,
        profile_image_url = EXCLUDED.profile_image_url,
        updated_at = CURRENT_TIMESTAMP
      `,
      [userId, key, url],
    );

    return res.status(200).json({
      message: "Profile image updated successfully",
      profile_image_url: url,
    });
  } catch (err) {
    console.error("Profile Image Upload Error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};

// 🔹 UPDATE PROFILE
export const updateProfile = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { email, current_address, head, category, password } = req.body;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized. User not found." });
    }

    // Fetch existing user
    const { rows: users } = await pool.query(
      "SELECT * FROM tbl_registeredusers WHERE id = $1",
      [userId],
    );

    if (users.length === 0) {
      return res.status(404).json({ message: "User not found." });
    }

    // 🧩 Duplicate checks (excluding self)
    if (email) {
      const emailCheck = await pool.query(
        "SELECT id FROM tbl_registeredusers WHERE email = $1 AND id != $2",
        [email, userId],
      );
      if (emailCheck.rows.length > 0)
        return res.status(400).json({ message: "Email already registered." });
    }

    // 🧩 Prepare update fields
    const updates = [];
    const values = [];
    let idx = 1;

    if (email) {
      updates.push(`email = $${idx++}`);
      values.push(email);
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

    const kycUpdateQuery = `UPDATE tbl_dsa_kyc SET current_address = $1 WHERE user_id = $2 RETURNING current_address`;

    const { rows: currentAddress } = await pool.query(kycUpdateQuery, [current_address, userId]);

    const { rows } = await pool.query(query, values);

    return res.status(200).json({
      message: "Profile updated successfully.",
      user: rows[0],
      current_address: currentAddress[0]?.current_address || null,
    });
  } catch (err) {
    console.error("Update Profile Error:", err);
    return res.status(500).json({ message: "Internal server error." });
  }
};

// 🔹 SEND EMAIL OTP NOT WORKING
export const sendEmailOtp = async (req, res) => {
  try {
    const userId = req.user.id;

    const userResult = await pool.query(
      `SELECT id, name, email, email_verified 
       FROM tbl_registeredusers 
       WHERE id = $1`,
      [userId]
    );

    if (userResult.rowCount === 0)
      return res.status(404).json({ message: "User not found" });

    const user = userResult.rows[0];

    if (user.email_verified)
      return res.status(400).json({ message: "Email already verified" });

    // Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Save OTP for 5 minutes
    otpStore.set(userId, {
      otp,
      expiresAt: Date.now() + 5 * 60 * 1000,
    });

    // Send email using Resend
    await resend.emails.send({
      from: "Infinity Arthvishva <no-reply@infinityarthvishva.com>",
      to: user.email,
      subject: "Your Email Verification OTP – Infinity Arthvishva",
      html: `
      <div style="font-family: Arial, sans-serif; background:#f5f7fb; padding:30px;">
        <div style="max-width:700px;margin:auto;background:white;border-radius:10px;overflow:hidden;box-shadow:0 5px 20px rgba(0,0,0,0.08);">

          <div style="text-align:center;padding:20px;">
            <img src="https://www.infinityarthvishva.com/logo.png" style="width:140px"/>
          </div>

          <div style="background:linear-gradient(90deg,#2076C7,#1CADA3);padding:18px;color:white;">
            <h2 style="margin:0;font-size:20px;">Email Verification OTP</h2>
          </div>

          <div style="padding:30px;color:#333;line-height:1.6;">
            <p>Dear <b>${user.name}</b>,</p>

            <p>
            Please use the following One-Time Password (OTP) to verify your email
            address for your <b>Infinity Arthvishva</b> account.
            </p>

            <div style="text-align:center;margin:25px 0;">
              <span style="font-size:34px;font-weight:bold;letter-spacing:8px;color:#2076C7;">
                ${otp}
              </span>
            </div>

            <p style="font-size:14px;color:#666;">
            This OTP will expire in <b>5 minutes</b>. For security reasons,
            please do not share this OTP with anyone.
            </p>

            <hr style="margin:25px 0;border:none;border-top:1px solid #eee;"/>

            <p style="font-size:14px;">
              📧 info@infinityarthvishva.com<br/>
              📞 1800 532 7600<br/>
              🌐 www.infinityarthvishva.com
            </p>

            <p style="margin-top:20px;">
              Regards,<br/>
              <b>Team Infinity Arthvishva</b>
            </p>

            <small style="color:#888;font-size:12px;">
              This is an automated email. Please do not reply.
            </small>
          </div>
        </div>
      </div>
      `,
    });

    return res.status(200).json({
      message: "OTP sent to your email successfully",
    });
  } catch (error) {
    console.error("Send Email OTP Error:", error);
    return res.status(500).json({ message: "Failed to send OTP" });
  }
};

//  VERIFY EMAIL OTP NOT WORKING
export const verifyEmailOtp = async (req, res) => {
  try {
    const userId = req.user.id;
    const { otp } = req.body;

    if (!otp)
      return res.status(400).json({ message: "OTP is required" });

    const record = otpStore.get(userId);

    if (!record || !record.otp)
      return res.status(400).json({ message: "OTP not found. Please request again." });

    if (Date.now() > record.expiresAt)
      return res.status(400).json({ message: "OTP expired. Please request a new one." });

    if (record.otp !== otp)
      return res.status(400).json({ message: "Invalid OTP" });

    // Update email verified
    await pool.query(
      `UPDATE tbl_registeredusers
       SET email_verified = TRUE,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [userId]
    );

    await updateKYCCompletion(userId);

    // Remove OTP
    otpStore.delete(userId);

    return res.status(200).json({
      message: "Email verified successfully",
    });
  } catch (error) {
    console.error("Verify Email OTP Error:", error);
    return res.status(500).json({ message: "OTP verification failed" });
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
        rl.rejection_note,
        rl.referral_lead_status,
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
      [dsaId],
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
      [department, sub_category],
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
      [department],
    );

    const departmentHeadId = deptHeadRes.rows[0]?.id || null;

    // 4️⃣ Insert Referral Lead
    // const result =
    await pool.query(
      `INSERT INTO tbl_referral_leads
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
      RETURNING id, lead_name, rm_id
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
      ],
    );
    // const lead = result.rows[0];

    // await sendPushToUser({
    //   userId: lead.rm_id, // RM who owns the DSA
    //   title: "New Lead Assigned",
    //   body: `A new lead ${lead.lead_name} has been created by DSA`,
    //   type: "lead_created"
    // });

    // TODO: Branch Referral Lead Pending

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
      dsa_id,
    } = req.body;

    // 🔴 MINIMAL VALIDATION (DO NOT OVERVALIDATE)
    if (
      !department ||
      !product_type ||
      !sub_category ||
      !client?.name ||
      !form_data
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid payload structure",
      });
    }

    // ✅ 2. SANITIZE INPUT
    const mobile =
      !client.mobile || client.mobile === "NA"
        ? null
        : client.mobile.trim();

    const email =
      !client.email || client.email === "NA"
        ? null
        : client.email.trim().toLowerCase();

    const name = client.name
      ?.trim()
      .replace(/\s+/g, " ")
      .toLowerCase()
      .replace(/\b\w/g, (c) => c.toUpperCase()); // capitalize each word

    // 🚫 DUPLICATE CHECK (FIXED)
    const duplicateCheck = await pool.query(`
      SELECT id, detail_lead_id
      FROM tbl_detail_leads
      WHERE contact_number = $1::VARCHAR
        AND (
          email = $2::VARCHAR OR $2::VARCHAR IS NULL
        )
        AND LOWER(sub_category) = LOWER($3::VARCHAR)
        AND lead_status != 'REJECTED'
      LIMIT 1
      `,
      [mobile, email, sub_category]
    );

    if (duplicateCheck.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: "This lead already exists for this client",
        existing_lead_id: duplicateCheck.rows[0].detail_lead_id,
      });
    }

    //? No Need 1️⃣ Referral RM (DSA only)
    // let referralRMId = null;
    // if (role === "DSA") {
    //   const dsaRes = await pool.query(
    //     `SELECT referred_by_rm FROM tbl_registeredusers WHERE id = $1`,
    //     [userId],
    //   );
    //   referralRMId = dsaRes.rows[0]?.referred_by_rm || null;
    // }

    let actualDsaId = null;
    let referralRMId = null;

    // ✅ CASE 1: DSA creates own lead
    if (role === "DSA" || role === "CUSTOMER") {
      actualDsaId = userId;

      const dsaRes = await pool.query(`
    SELECT referred_by_rm
    FROM tbl_registeredusers
    WHERE id = $1
    `,
        [userId]
      );

      referralRMId = dsaRes.rows[0]?.referred_by_rm || null;
    }

    // ✅ CASE 2: RM creates on behalf of DSA
    else if (role === "RM") {

      if (!dsa_id) {
        return res.status(400).json({
          success: false,
          message: "DSA ID is required",
        });
      }

      // Verify DSA belongs to RM
      const dsaCheck = await pool.query(`
    SELECT id, referred_by_rm, branch_id
    FROM tbl_registeredusers
    WHERE id = $1
      AND role = 'DSA'
      AND referred_by_rm = $2
    `,
        [dsa_id, userId]
      );

      if (dsaCheck.rows.length === 0) {
        return res.status(403).json({
          success: false,
          message: "Invalid DSA selection",
        });
      }

      actualDsaId = dsa_id;
      referralRMId = userId;
    }
    // ✅ CASE 3: CUSTOMER creates directly
    else if (role === "BRANCH") {
      if (dsa_id) {
        actualDsaId = dsa_id;
      } else {
        actualDsaId = userId;
      }
    }

    // 2️⃣ Assign RM
    const rmRes = await pool.query(`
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
      [department, sub_category],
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
    const deptHeadRes = await pool.query(`
      SELECT id FROM tbl_registeredusers
      WHERE role = 'DEPARTMENTHEAD'
        AND department = $1
      LIMIT 1`,
      [department],
    );

    const departmentHeadId = deptHeadRes.rows[0]?.id || null;

    // 5️⃣ Generate Lead ID
    const fy = getFinancialYear();
    const prefix = getSubCategoryPrefix(sub_category);
    const likePattern = `${prefix}/${fy}/%`;

    const seqRes = await pool.query(`SELECT COALESCE(
    MAX(
      CAST(SPLIT_PART(detail_lead_id, '/', 3) AS INTEGER)
    ), 0
  ) + 1 AS seq
  FROM tbl_detail_leads
  WHERE sub_category = $1
  AND detail_lead_id LIKE $2`,
      [sub_category, likePattern],
    );

    const seq = String(seqRes.rows[0].seq).padStart(4, "0");
    const detailLeadId = `${prefix}/${fy}/${seq}`;

    //? No Need get branch of DSA
    // const branch = await pool.query(
    //   "SELECT branch_id FROM tbl_registeredusers WHERE id = $1 LIMIT 1",
    //   [userId]
    // );

    // const branch = await pool.query(`SELECT branch_id FROM tbl_registeredusers WHERE id = $1 LIMIT 1`, [actualDsaId]);

    // const branchId = branch.rows[0].branch_id;

    let branchId = null;

    if (actualDsaId) {
      const branch = await pool.query(`
    SELECT branch_id
    FROM tbl_registeredusers
    WHERE id = $1
    LIMIT 1`,
        [actualDsaId]
      );
      branchId = branch.rows[0]?.branch_id || null;
    }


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
    form_data,
    branch_id,
    lead_created_by_id,
    lead_created_by_role)
  VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
  RETURNING id`,
      [
        detailLeadId,
        actualDsaId,
        referralRMId,
        assignedRMId,
        departmentHeadId,
        department,
        product_type,
        sub_category,
        name,
        mobile,
        email,
        status,
        meta.is_self_login ?? false,
        form_data,
        branchId,
        userId,
        role
      ],
    );
    const leadDbId = leadInsert.rows[0]?.id;

    if (!leadDbId) {
      throw new Error("Lead insert failed: leadDbId is null");
    }

    await pool.query(
      `UPDATE tbl_detail_leads
      SET
        lead_status = 'NEW',
        rm_acceptance_status = 'PENDING',
        first_assigned_rm_id = assigned_rm_id,
        rm_assigned_at = NOW(),
        rm_action_deadline = NOW() + INTERVAL '3 days'
      WHERE id = $1
      `,
      [leadDbId],
    );

    const rulesRes = await pool.query(`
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
      [department, product_type, sub_category, form_data],
    );

    for (const r of rulesRes.rows) {
      await pool.query(
        `INSERT INTO tbl_detail_lead_required_documents
        (detail_lead_db_id, document_key, document_label, is_mandatory)
        VALUES ($1,$2,$3,$4)
        ON CONFLICT (detail_lead_db_id, document_key) DO NOTHING`,
        [leadDbId, r.document_key, r.document_label, r.is_mandatory],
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
        dl.lead_status,
        dl.form_data,
        dl.department,
        dl.sub_category,
        dl.created_at,
        dl.disbursement_amount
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

// 🔹 GET COMPLETED DETAIL LEADS
export const getCompletedDetailLeads = async (req, res) => {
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
        dl.id,
        dl.detail_lead_id,
        dl.lead_name,
        dl.contact_number,
        dl.is_self_login,
        dl.lead_status,
        dl.department,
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

        dl.created_at
      FROM tbl_detail_leads dl
      WHERE dl.dsa_id = $1
        AND dl.lead_status = 'COMPLETED'
      ORDER BY dl.created_at DESC
    `;

    const { rows } = await pool.query(query, [userId]);

    return res.status(200).json({
      success: true,
      count: rows.length,
      data: rows,
    });
  } catch (error) {
    console.error("Error fetching completed detail leads:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching completed detail leads",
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
export const uploadDetailLeadDocument = async (req, res) => {
  const client = await pool.connect();
  try {
    const { leadDbId, metadata } = req.body;
    const userId = req.user.id;

    if (!req.files || req.files.length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "No files provided" });
    }

    // Parse the metadata sent from frontend
    const parsedMeta = JSON.parse(metadata);

    // 1. Verify Lead exists
    const leadRes = await client.query(
      `SELECT id, detail_lead_id, department FROM tbl_detail_leads WHERE detail_lead_id = $1`,
      [leadDbId],
    );

    if (leadRes.rows.length === 0) {
      return res
        .status(404)
        .json({ success: false, message: "Lead not found" });
    }

    const {
      id: detailLeadDbId,
      detail_lead_id: leadCode,
      department,
    } = leadRes.rows[0];

    await client.query("BEGIN"); // Start transaction

    // 2. Process each file
    for (let i = 0; i < req.files.length; i++) {
      const file = req.files[i];
      const meta = parsedMeta[i]; // This matches the file at the same index

      // Upload to S3
      const { url: fileUrl } = await compressAndUploadToS3(file, {
        userId,
        leadCode,
        department,
        document_key: meta.key,
      });

      // Insert into DB
      await client.query(
        `INSERT INTO tbl_detail_lead_documents 
        (detail_lead_id, document_key, document_label, file_url) 
        VALUES ($1, $2, $3, $4)`,
        [detailLeadDbId, meta.key, meta.label, fileUrl],
      );

      // Update Requirement status
      await client.query(
        `UPDATE tbl_detail_lead_required_documents 
         SET uploaded = true 
         WHERE detail_lead_db_id = $1 AND document_key = $2`,
        [detailLeadDbId, meta.key],
      );
    }

    await client.query("COMMIT");

    return res.json({
      success: true,
      message: `${req.files.length} documents uploaded successfully`,
    });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Detailed Upload Error:", err);
    return res.status(500).json({
      success: false,
      message: err.message || "Internal server error",
    });
  } finally {
    client.release();
  }
};

export const getSignedUrl = async (req, res) => {
  try {
    const { documentId } = req.params;

    // 1️⃣ Get S3 key from DB
    const docRes = await pool.query(
      `
      SELECT file_url
      FROM tbl_detail_lead_documents
      WHERE id = $1
      `,
      [documentId],
    );

    if (!docRes.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    const s3Key = docRes.rows[0].file_url;

    // 2️⃣ Generate signed URL
    const url = s3.getSignedUrl("getObject", {
      Bucket: process.env.S3_BUCKET_NAME,
      Key: s3Key,
      // Expires: 300, // 5 minutes
    });

    return res.json({
      success: true,
      url,
    });
  } catch (err) {
    console.error("Signed URL Error:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to generate download link",
    });
  }
};

//🔹 Fetch Pending & Uploaded Documents API
export const getAllDocuments = async (req, res) => {
  const leadDbId = req.params.leadId;

  const pending = await pool.query(
    `SELECT document_key, document_label FROM tbl_detail_lead_required_documents
     WHERE detail_lead_db_id = $1 AND uploaded = false`,
    [leadDbId],
  );

  const uploaded = await pool.query(
    `SELECT document_key, document_label, file_url, uploaded_at
     FROM tbl_detail_lead_documents WHERE detail_lead_id = $1`,
    [leadDbId],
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

// 🔹 REFRESH TOKEN (Mobile - GET)
export const refreshToken = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;

    // Must be: "Bearer <token>"
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Token missing." });
    }

    const token = authHeader.split(" ")[1];

    // Verify existing token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Re-sign token with extended expiry
    const newToken = jwt.sign(
      {
        id: decoded.id,
        adv_id: decoded.adv_id,
        email: decoded.email,
        role: decoded.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "30h" },
    );
    const appVersions = await pool.query("select * from tbl_app_versions");

    return res.status(200).json({
      message: "Token refreshed successfully.",
      token: newToken,
      version: '1.0.12',
      android_version: appVersions.rows[0].android_app_version,
      ios_version: appVersions.rows[0].ios_app_version,
    });

  } catch (err) {
    console.error("Refresh Token Error:", err.message);

    return res.status(401).json({
      message: "Invalid or expired token.",
    });
  }
};

// 🔹 VERIFY PAN USING SANDBOX API + UPDATE PROFILE
const formatName = (name = "") => {
  return name
    .toLowerCase()
    .split(" ")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
};

// Verify Pan and Update Profile Name
export const verifyPanAndUpdateProfile = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { pan, name_as_per_pan, date_of_birth } = req.body;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized user." });
    }

    if (!pan || !name_as_per_pan || !date_of_birth) {
      return res.status(400).json({
        message: "PAN, Name and Date of Birth are required.",
      });
    }

    const token = await getSandboxToken();

    const response = await axios.post(
      `${process.env.SANDBOX_BASE_URL}/kyc/pan/verify`,
      {
        "@entity": "in.co.sandbox.kyc.pan_verification.request",
        pan: pan.toUpperCase(),
        name_as_per_pan,
        date_of_birth,
        consent: "Y",
        reason: "PAN Verification",
      },
      {
        headers: {
          Authorization: token,
          "x-api-key": process.env.SANDBOX_API_KEY,
          "Content-Type": "application/json",
        },
        timeout: 15000,
      },
    );

    const apiRes = response.data;

    //? Updated this part
    const toISO = (dob) => {
      const clean = dob.replace(/\//g, "-");
      const [day, month, year] = clean.split("-");
      return `${year}-${month}-${day}`;
    };

    const dbDob = toISO(date_of_birth);

    if (apiRes.code !== 200 || !apiRes.data || apiRes.data.status !== "valid") {
      return res.status(400).json({
        message: "PAN verification failed.",
      });
    }

    if (
      apiRes.data.name_as_per_pan_match !== true ||
      apiRes.data.date_of_birth_match !== true
    ) {
      return res.status(400).json({
        message: "PAN details do not match with provided information.",
      });
    }

    // ✅ NEW: Update main user table name + pan + pan_verified
    const formattedName = formatName(name_as_per_pan);

    await pool.query(`
      UPDATE tbl_registeredusers
      SET 
        name = $1,
        pan = $2,
        pan_dob = $3,
        pan_verified = true,
        updated_at = NOW()
      WHERE id = $4`,
      [formattedName, apiRes.data.pan, dbDob, userId],
    );

    await updateKYCCompletion(userId);

    return res.status(200).json({
      message: "PAN verified successfully.",
      data: {
        pan: apiRes.data.pan,
        name: formattedName,
        status: apiRes.data.status,
        category: apiRes.data.category,
        aadhaar_seeding_status: apiRes.data.aadhaar_seeding_status,
      },
    });
  } catch (err) {
    console.error("PAN Verification Error:", err?.response?.data || err);

    return res.status(500).json({
      message: "PAN verification service failed.",
    });
  }
};

// Verify Bank Account using Penny Drop API
const normalizeName = (name = "") =>
  name
    .toUpperCase()
    .replace(/[^A-Z ]/g, "")
    .replace(/\s+/g, " ")
    .trim();

export const verifyBankPennyDrop = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { bank_name, bank_account_number, ifsc_code } = req.body;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (!bank_account_number || !ifsc_code || !bank_name) {
      return res.status(400).json({
        message: "Bank name, account number and IFSC are required",
      });
    }

    // 🔹 Get user & PAN verification status first
    const { rows: users } = await pool.query(
      `SELECT name, pan_verified FROM tbl_registeredusers WHERE id = $1`,
      [userId],
    );

    const { rows: entityRows } = await pool.query(`
  SELECT entity_type, firm_type
  FROM tbl_registeredusers
  WHERE id = $1
  `,
      [userId]
    );

    const entity = entityRows[0];

    if (!users.length) {
      return res.status(404).json({ message: "User not found" });
    }

    // 🚨 NEW: Block bank verification if PAN not verified
    if (!users[0].pan_verified) {
      return res.status(400).json({
        message: "Please verify your PAN first before bank verification.",
      });
    }

    // 🔐 Get Sandbox JWT Token
    const token = await getSandboxToken();

    // 🔹 Call Sandbox Penny Drop API (GET)
    const response = await axios.get(
      `${process.env.SANDBOX_BASE_URL}/bank/${ifsc_code}/accounts/${bank_account_number}/verify`,
      {
        headers: {
          Authorization: token, // ⚠️ NO Bearer
          "x-api-key": process.env.SANDBOX_API_KEY,
          "Content-Type": "application/json",
        },
        timeout: 20000,
      },
    );

    const apiRes = response.data;

    if (
      apiRes.code !== 200 ||
      !apiRes.data ||
      apiRes.data.account_exists !== true
    ) {
      return res.status(400).json({
        message: apiRes?.data?.message || "Bank verification failed",
      });
    }

    const profileName = normalizeName(users[0].name);
    const bankNameAtBank = normalizeName(apiRes.data.name_at_bank || "");

    // Split into tokens & remove very small words (like A, K, M)
    const profileTokens = profileName
      .split(" ")
      .filter((token) => token.length > 1);

    const bankTokens = bankNameAtBank
      .split(" ")
      .filter((token) => token.length > 1);

    if (!profileTokens.length || !bankTokens.length) {
      return res.status(400).json({
        message: "Unable to validate bank account holder name",
      });
    }

    // Count matching words
    const matchCount = profileTokens.filter((token) =>
      bankTokens.includes(token),
    ).length;

    // Require at least 1 meaningful word match
    const nameMatched = matchCount >= 1;

    if (!nameMatched) {
      return res.status(400).json({
        message: `The entered name "${bankNameAtBank}" does not match your profile name. It appears to be a bank or company name. Please enter correct bank  as per your profile.`,
        account_holder_name: apiRes.data.name_at_bank,
      });
    }

    // 🔹 UPSERT into tbl_dsa_kyc
    await pool.query(`
      INSERT INTO tbl_dsa_kyc (
        user_id,
        bank_name,
        bank_account_number,
        ifsc_code,
        bank_verified,
        updated_at
      )
      VALUES ($1, $2, $3, $4, true, NOW())
      ON CONFLICT (user_id)
      DO UPDATE SET
        bank_name = EXCLUDED.bank_name,
        bank_account_number = EXCLUDED.bank_account_number,
        ifsc_code = EXCLUDED.ifsc_code,
        bank_verified = true,
        updated_at = NOW()
      `,
      [userId, bank_name, bank_account_number, ifsc_code],
    );

    // 🔹 Partnership flow
    if (entity?.entity_type === "Non-Individual" && entity?.firm_type === "PARTNERSHIP") {
      await updatePartnershipKYCCompletion(userId);
    } else {
      await updateKYCCompletion(userId);
    }

    return res.status(200).json({
      status: "success",
      message: apiRes.data.message,
      data: {
        bank_name,
        account_holder_name: apiRes.data.name_at_bank,
        utr: apiRes.data.utr,
        amount_deposited: apiRes.data.amount_deposited,
      },
    });
  } catch (error) {
    console.error(
      "Bank Verification Error:",
      error?.response?.data || error.message
    );

    // Sandbox API error response
    if (error.response) {
      return res.status(error.response.status || 500).json({
        status: "error",
        message:
          error.response.data?.message ||
          error.response.data?.error ||
          "Bank verification failed from provider",
        provider_error: error.response.data,
      });
    }

    // Timeout error
    if (error.code === "ECONNABORTED") {
      return res.status(504).json({
        status: "error",
        message: "Bank verification service timed out. Please try again.",
      });
    }

    // Network / unknown error
    return res.status(500).json({
      status: "error",
      message: "Internal server error during bank verification",
      error: error.message,
    });
  }
};

// 🔹 Generate Aadhaar OTP
export const generateAadhaarOtp = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { aadhaar_number } = req.body;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    // const { rows: user } = await pool.query(
    //   `SELECT pan_verified FROM tbl_registeredusers WHERE id = $1`,
    //   [userId]
    // );

    // if (!user[0]?.pan_verified) {
    //   return res.status(400).json({
    //     message: "Verify PAN first"
    //   });
    // }

    if (!aadhaar_number || aadhaar_number.length !== 12) {
      return res.status(400).json({
        message: "Valid 12-digit Aadhaar number is required",
      });
    }

    // 🔐 Step 1: Get JWT Token
    const token = await getSandboxToken();

    // 🔹 Step 2: Call Aadhaar OTP API
    const response = await axios.post(
      `${process.env.SANDBOX_BASE_URL}/kyc/aadhaar/okyc/otp`,
      {
        "@entity": "in.co.sandbox.kyc.aadhaar.okyc.otp.request",
        aadhaar_number,
        consent: "Y",
        reason: "Aadhaar Verification",
      },
      {
        headers: {
          Authorization: token, // ⚠️ NO Bearer
          "x-api-key": process.env.SANDBOX_API_KEY,
          "x-api-version": process.env.SANDBOX_API_VERSION,
          "Content-Type": "application/json",
        },
        timeout: 15000,
      },
    );

    const apiRes = response.data;

    if (apiRes.code !== 200) {
      return res.status(400).json({
        message: apiRes.message || "OTP generation failed",
      });
    }

    return res.status(200).json({
      status: "success",
      message: apiRes?.data?.message || "OTP sent successfully",
      reference_id: apiRes?.data?.reference_id,
      transaction_id: apiRes?.transaction_id,
    });
  } catch (error) {
    console.error("Aadhaar OTP Error:", error?.response?.data || error.message);

    return res.status(500).json({
      message: "Aadhaar OTP service failed",
    });
  }
};

// 🔹 Verify Aadhaar OTP
export const verifyAadhaarOtp = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { reference_id, otp, aadhaar_number } = req.body;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (!reference_id || !otp || !aadhaar_number) {
      return res.status(400).json({
        message: "Reference ID, OTP and Aadhaar number are required",
      });
    }

    // 🔐 Get Sandbox JWT
    const token = await getSandboxToken();

    // 🔹 Call Aadhaar Verify API
    const response = await axios.post(
      `${process.env.SANDBOX_BASE_URL}/kyc/aadhaar/okyc/otp/verify`,
      {
        "@entity": "in.co.sandbox.kyc.aadhaar.okyc.request",
        reference_id: String(reference_id),
        otp: String(otp),
      },
      {
        headers: {
          Authorization: token, // ⚠️ NO Bearer
          "x-api-key": process.env.SANDBOX_API_KEY,
          "x-api-version": process.env.SANDBOX_API_VERSION,
          "Content-Type": "application/json",
        },
        timeout: 30000,
      },
    );

    const apiRes = response.data;

    // 🔴 Handle invalid OTP / expired
    if (!apiRes?.data || apiRes.data.status !== "VALID") {
      return res.status(400).json({
        message: apiRes?.data?.message || "Aadhaar verification failed",
      });
    }

    // ✅ Aadhaar Verified → UPSERT in tbl_dsa_kyc
    await pool.query(
      `
      INSERT INTO tbl_dsa_kyc (
        user_id,
        aadhaar_number,
        aadhaar_verified,
        aadhaar_kyc_data,
        updated_at
      )
      VALUES ($1, $2, true, $3, NOW())
      ON CONFLICT (user_id)
      DO UPDATE SET
        aadhaar_number = EXCLUDED.aadhaar_number,
        aadhaar_verified = true,
        aadhaar_kyc_data = EXCLUDED.aadhaar_kyc_data,
        updated_at = NOW()
      `,
      [userId, aadhaar_number, JSON.stringify(apiRes.data)],
    );

    // 🔹 Optional: Check if full KYC complete
    // const { rows } = await pool.query(
    //   `SELECT bank_verified, aadhaar_verified, gst_verified
    //    FROM tbl_dsa_kyc WHERE user_id = $1`,
    //   [userId]
    // );

    // if (rows.length) {
    //   const { bank_verified, aadhaar_verified, gst_verified } = rows[0];

    //   if (bank_verified && aadhaar_verified) {
    //     await pool.query(
    //       `UPDATE tbl_dsa_kyc
    //        SET kyc_completed = true, updated_at = NOW()
    //        WHERE user_id = $1`,
    //       [userId]
    //     );
    //   }
    // }

    await updateKYCCompletion(userId);

    return res.status(200).json({
      status: "success",
      message: "Aadhaar verified successfully",
      data: {
        name: apiRes.data.name,
        gender: apiRes.data.gender,
        date_of_birth: apiRes.data.date_of_birth,
        aadhaar_verified: true,
        aadhaar_number: aadhaar_number,
      },
    });
  } catch (error) {
    console.error(
      "Aadhaar Verify Error:",
      error?.response?.data || error.message,
    );

    return res.status(500).json({
      message: "Aadhaar verification service failed",
    });
  }
};

// 🔹 Verify GST using GSTIN Search API
export const verifyGST = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { gst_number } = req.body;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (!gst_number) {
      return res.status(400).json({
        message: "GST number is required",
      });
    }

    // 🔎 Basic GSTIN format validation (15 chars)
    const gstRegex =
      /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

    if (!gstRegex.test(gst_number)) {
      return res.status(422).json({
        message: "Invalid GSTIN format",
      });
    }

    // 🔐 Get Sandbox JWT
    const token = await getSandboxToken();

    // 🔹 Call GST Search API
    const response = await axios.post(
      `${process.env.SANDBOX_BASE_URL}/gst/compliance/public/gstin/search`,
      {
        gstin: gst_number,
      },
      {
        headers: {
          Authorization: token, // ⚠️ NO Bearer
          "x-api-key": process.env.SANDBOX_API_KEY,
          "x-api-version": process.env.SANDBOX_API_VERSION,
          "Content-Type": "application/json",
        },
        timeout: 30000,
      },
    );

    const apiRes = response.data;

    // ❌ No record found
    if (
      apiRes?.data?.status_cd === "0" ||
      apiRes?.data?.error?.error_cd === "FO8000"
    ) {
      return res.status(404).json({
        message: "No GST record found",
      });
    }

    const gstData = apiRes?.data?.data;

    if (!gstData) {
      return res.status(400).json({
        message: "GST verification failed",
      });
    }

    // ✅ GST Verified (Status should be Active ideally)
    const isActive = gstData.sts === "Active";

    await pool.query(
      `
      INSERT INTO tbl_dsa_kyc (
        user_id,
        gst_number,
        gst_verified,
        gst_kyc_data,
        updated_at
      )
      VALUES ($1, $2, $3, $4, NOW())
      ON CONFLICT (user_id)
      DO UPDATE SET
        gst_number = EXCLUDED.gst_number,
        gst_verified = EXCLUDED.gst_verified,
        gst_kyc_data = EXCLUDED.gst_kyc_data,
        updated_at = NOW()
      `,
      [userId, gst_number, isActive, JSON.stringify(gstData)],
    );

    return res.status(200).json({
      message: "GST verified successfully",
      data: {
        gst_number: gst_number,
        legal_name: gstData.lgnm,
        trade_name: gstData.tradeNam,
        constitution: gstData.ctb,
        gst_status: gstData.sts,
        registration_date: gstData.rgdt,
        gst_verified: isActive,
      },
    });
  } catch (error) {
    console.error("GST Verify Error:", error?.response?.data || error.message);

    return res.status(500).json({
      message: "GST verification service failed",
    });
  }
};

// 🔹 Verify PAN–Aadhaar Link Status
export const verifyPanAadhaarLink = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    // 🔹 Get PAN from tbl_registeredusers
    const { rows } = await pool.query(
      `SELECT pan, pan_verified FROM tbl_registeredusers WHERE id = $1`,
      [userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    const { pan, pan_verified } = rows[0];

    if (!pan || pan === "NA" || pan_verified === false) {
      return res.status(400).json({
        message: "PAN not available. Please update your PAN first",
      });
    }

    // 🔹 Get Aadhaar from tbl_dsa_kyc
    const { rows: kycRows } = await pool.query(
      `SELECT aadhaar_number FROM tbl_dsa_kyc WHERE user_id = $1`,
      [userId]
    );

    if (kycRows.length === 0 || !kycRows[0].aadhaar_number) {
      return res.status(404).json({
        message:
          "Aadhaar number not found. Please complete Aadhaar verification first.",
      });
    }

    const aadhaar = String(kycRows[0].aadhaar_number).trim();

    // 🔎 Validate PAN format
    const panRegex =
      /^[A-Z]{3}[PCFTGHLABJ]{1}[A-Z]{1}[0-9]{4}[A-Z]{1}$/;

    if (!panRegex.test(pan.toUpperCase())) {
      return res.status(422).json({
        message: "Invalid PAN format",
      });
    }

    // 🔐 Get Sandbox JWT
    const token = await getSandboxToken();

    // 🔹 Call Sandbox PAN–Aadhaar Status API
    const response = await axios.post(
      `${process.env.SANDBOX_BASE_URL}/kyc/pan-aadhaar/status`,
      {
        "@entity": "in.co.sandbox.kyc.pan_aadhaar.status",
        pan: pan.toUpperCase(),
        aadhaar_number: aadhaar,
        consent: "Y",
        reason: "verify",
      },
      {
        headers: {
          Authorization: token,
          "x-api-key": process.env.SANDBOX_API_KEY,
          "x-api-version": process.env.SANDBOX_API_VERSION,
          "Content-Type": "application/json",
        },
        timeout: 30000,
      }
    );

    const apiRes = response.data;

    if (!apiRes?.data) {
      return res.status(400).json({
        message: "PAN-Aadhaar verification failed",
      });
    }

    const seedingStatus = apiRes.data.aadhaar_seeding_status;
    const isLinked = seedingStatus === "y";

    // 🔹 Update status in tbl_dsa_kyc
    await pool.query(`
      UPDATE tbl_dsa_kyc
      SET pan_aadhaar_linked = $1,
          updated_at = NOW()
      WHERE user_id = $2
      `,
      [isLinked, userId]
    );

    // 🔹 Optional: Check if full KYC complete
    // const { rows: kycStatusRows } = await pool.query(
    //   `SELECT bank_verified, aadhaar_verified
    //    FROM tbl_dsa_kyc WHERE user_id = $1`,
    //   [userId]
    // );

    // if (kycStatusRows.length) {
    //   const { bank_verified, aadhaar_verified } = kycStatusRows[0];

    //   if (bank_verified && aadhaar_verified && pan_verified) {
    //     await pool.query(
    //       `UPDATE tbl_dsa_kyc
    //        SET kyc_completed = true, updated_at = NOW()
    //        WHERE user_id = $1`,
    //       [userId]
    //     );
    //   }
    // }

    await updateKYCCompletion(userId);

    return res.status(200).json({
      message: apiRes.data.message,
      data: {
        pan_number: pan,
        pan_aadhaar_linked: isLinked,
      },
    });

  } catch (error) {
    console.error(
      "PAN-Aadhaar Verify Error:",
      error?.response?.data || error.message
    );

    return res.status(500).json({
      message: "PAN-Aadhaar verification service failed",
    });
  }
};

// 🔹 Helper function to check if all KYC steps are complete and set kyc_completed flag
const updateKYCCompletion = async (userId) => {
  await pool.query(`
    UPDATE tbl_dsa_kyc k
    SET 
      kyc_completed = (
        SELECT 
          COALESCE(u.email_verified, false)
          -- AND COALESCE(k.phone_verified, false) -- 🔥 temporarily disabled for old users
          AND COALESCE(u.pan_verified, false)
          AND COALESCE(k.aadhaar_verified, false)
          AND COALESCE(k.pan_aadhaar_linked, false)
          AND COALESCE(k.bank_verified, false)
          AND (
            -- GST rule
            u.entity_type = 'Individual'
            OR COALESCE(k.gst_verified, false)
          )
        FROM tbl_registeredusers u
        WHERE u.id = k.user_id
      ),
      updated_at = NOW()
    WHERE k.user_id = $1
      -- 🔥 avoid unnecessary writes
      AND k.kyc_completed IS DISTINCT FROM (
        SELECT 
          COALESCE(u.email_verified, false)
          -- AND COALESCE(k.phone_verified, false) -- 🔥 temporarily disabled for old users
          AND COALESCE(u.pan_verified, false)
          AND COALESCE(k.aadhaar_verified, false)
          AND COALESCE(k.pan_aadhaar_linked, false)
          AND COALESCE(k.bank_verified, false)
          AND (
            u.entity_type = 'Individual'
            OR COALESCE(k.gst_verified, false)
          )
        FROM tbl_registeredusers u
        WHERE u.id = k.user_id
      )
  `, [userId]);
};

const updatePartnershipKYCCompletion = async (userId) => {
  try {
    // 🔹 Check if any partner is still not verified
    const { rows } = await pool.query(`
      SELECT 
        COUNT(*) FILTER (WHERE COALESCE(is_verified, false) = false) AS pending_count,
        COUNT(*) AS total_count
      FROM tbl_partnership_partners
      WHERE user_id = $1`,
      [userId]
    );

    const pendingCount = Number(rows[0]?.pending_count || 0);
    const totalCount = Number(rows[0]?.total_count || 0);

    // 🔹 Validation checks
    if (totalCount === 0) {
      return {
        status: false,
        message: "No partnership partners found",
      };
    }

    // 🔹 Get bank verification status
    const { rows: kycRows } = await pool.query(`
      SELECT COALESCE(bank_verified, false) AS bank_verified
      FROM tbl_dsa_kyc
      WHERE user_id = $1
      LIMIT 1
      `,
      [userId]
    );

    const bankVerified = kycRows[0]?.bank_verified || false;

    if (!bankVerified) {
      return {
        status: false,
        message: "Bank verification pending",
      };
    }

    // 🔹 Mark KYC completed only if all partners are verified
    const kycCompleted = totalCount > 0 && pendingCount === 0 && bankVerified === true;

    await pool.query(`
      UPDATE tbl_dsa_kyc
      SET 
        kyc_completed = $1,
        updated_at = NOW()
      WHERE user_id = $2
      `,
      [kycCompleted, userId]
    );


  } catch (error) {
    console.error(
      "Partnership KYC Completion Error:",
      error.message
    );
    return {
      status: false,
      message: "Failed to update partnership KYC",
    };

  }
};

// LLP / PVT
export const verifyCompanyAndDirectors = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { company_id } = req.body; // CIN or LLPIN

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized user." });
    }

    if (!company_id) {
      return res.status(400).json({
        message: "CIN / LLPIN is required.",
      });
    }

    const token = await getSandboxToken();

    const response = await axios.post(
      `${process.env.SANDBOX_BASE_URL}/mca/company/master-data/search`,
      {
        "@entity": "in.co.sandbox.kyc.mca.master_data.request",
        id: company_id,
        consent: "Y",
        reason: "Company KYC Verification",
      },
      {
        headers: {
          Authorization: token,
          "x-api-key": process.env.SANDBOX_API_KEY,
          "x-api-version": process.env.SANDBOX_API_VERSION,
          "Content-Type": "application/json",
        },
        timeout: 15000,
      }
    );

    const apiRes = response.data;

    await pool.query(`
      INSERT INTO tbl_cin_verification_logs (user_id, cin, is_valid, raw_response)
      VALUES ($1, $2, $3, $4)`,
      [
        userId,
        companyData.cin || companyData.llpin,
        true,
        apiRes,
      ]
    );

    if (apiRes.code !== 200 || !apiRes.data) {

      await pool.query(`
        INSERT INTO tbl_cin_verification_logs (user_id, cin, is_valid, raw_response)
        VALUES ($1, $2, $3, $4)`,
        [
          userId,
          company_id,
          false,
          apiRes,
        ]
      );

      return res.status(400).json({
        message: "Invalid CIN / LLPIN.",
      });
    }

    const data = apiRes.data;

    // 🔹 Extract based on entity type
    let companyData = null;
    let directors = [];

    if (data.company_master_data) {
      companyData = data.company_master_data;
      directors = data["directors/signatory_details"] || [];
    } else if (data.llp_master_data) {
      companyData = data.llp_master_data;
      directors = data["directors/signatory_details"] || [];
    } else {
      return res.status(400).json({
        message: "Unable to fetch company data.",
      });
    }

    // 🔹 Format Name
    const companyName =
      companyData.company_name || companyData.llp_name;

    // 🔹 Update main user table
    await pool.query(
      `
      UPDATE tbl_registeredusers
      SET 
        name = $1,
        cin = $2,
        llpin = $3,
        cin_verified = true,
        entity_verified = true,
        updated_at = NOW()
      WHERE id = $4
      `,
      [
        companyName,
        companyData.cin || null,
        companyData.llpin || null,
        userId,
      ]
    );

    // 🔹 Store company details
    await pool.query(
      `
      INSERT INTO tbl_company_details 
      (user_id, cin, llpin, roc_code, registration_number, date_of_incorporation, company_status, registered_address, email_id, raw_response)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
      ON CONFLICT (user_id) DO UPDATE SET
        cin = EXCLUDED.cin,
        llpin = EXCLUDED.llpin,
        roc_code = EXCLUDED.roc_code,
        registration_number = EXCLUDED.registration_number,
        date_of_incorporation = EXCLUDED.date_of_incorporation,
        company_status = EXCLUDED.company_status,
        registered_address = EXCLUDED.registered_address,
        email_id = EXCLUDED.email_id,
        raw_response = EXCLUDED.raw_response
      `,
      [
        userId,
        companyData.cin || null,
        companyData.llpin || null,
        companyData.roc_code || null,
        companyData.registration_number || null,
        companyData.date_of_incorporation || null,
        companyData.company_status || companyData.llp_status || null,
        companyData.registered_address || null,
        companyData.email_id || null,
        apiRes,
      ]
    );

    // 🔹 Clear old directors (important for re-verification)
    await pool.query(
      `DELETE FROM tbl_company_directors WHERE user_id = $1`,
      [userId]
    );

    // 🔹 Insert directors
    for (const dir of directors) {
      await pool.query(
        `
        INSERT INTO tbl_company_directors 
        (user_id, name, din, designation, begin_date)
        VALUES ($1,$2,$3,$4,$5)
        `,
        [
          userId,
          dir.name,
          dir["din/pan"] || null,
          dir.designation || null,
          dir.begin_date || null,
        ]
      );
    }

    // await updateKYCCompletion(userId);

    return res.status(200).json({
      message: "Company verified successfully.",
      data: {
        company_name: companyName,
        cin: companyData.cin || null,
        llpin: companyData.llpin || null,
        total_directors: directors.length,
      },
    });
  } catch (err) {
    console.error("CIN Verification Error:", err?.response?.data || err);

    return res.status(500).json({
      message: "Company verification failed.",
    });
  }
};

// 🔹 GET USER TDS (For Download / View)
export const getUserTds = async (req, res) => {
  try {

    const userId = req.user?.id;

    if (!userId) {
      return res.status(400).json({
        message: "User ID missing in token."
      });
    }

    // 🔹 Fetch TDS Data
    const query = `
      SELECT
        id,
        user_id,
        adv_id,
        name,
        pan,
        q1_count AS q1,
        q2_count AS q2,
        q3_count AS q3,
        q_total,
        q1_pdf_url,
        q2_pdf_url,
        q3_pdf_url,
        updated_at
      FROM tbl_dsa_tds
      WHERE user_id = $1
      LIMIT 1
    `;

    const tdsTotal = `
    SELECT SUM(tds_amount) FROM tbl_detail_leads 
    where dsa_id = $1 AND lead_status = 'COMPLETED' 
    `
    const { rows: tdsTotalRows } = await pool.query(tdsTotal, [userId]);

    const { rows } = await pool.query(query, [userId]);

    if (rows.length === 0) {
      return res.status(404).json({
        message: "TDS data not found."
      });
    }

    return res.status(200).json({
      message: "TDS data fetched successfully.",
      tds: rows[0],
      tdsTotal: tdsTotalRows[0]
    });

  } catch (error) {
    console.error("Get User TDS Error:", error);

    return res.status(500).json({
      message: "Internal server error."
    });
  }
};

// Generate Referral Code
export const getReferralCode = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(400).json({ message: "User ID missing in token." });
    }

    // 1. Get user
    const userQuery = `
      SELECT id, name, referral_code
      FROM tbl_registeredusers
      WHERE id = $1
      LIMIT 1;
    `;

    const { rows } = await pool.query(userQuery, [userId]);

    if (rows.length === 0) {
      return res.status(404).json({ message: "User not found." });
    }

    let user = rows[0];
    let referralCode = user.referral_code;

    // 2. Generate referral code if not exists
    if (!referralCode) {
      referralCode = generateReferralCode(user.name, user.id);

      const updateQuery = `
        UPDATE tbl_registeredusers
        SET referral_code = $1
        WHERE id = $2
        RETURNING referral_code;
      `;

      const updated = await pool.query(updateQuery, [
        referralCode,
        userId,
      ]);

      referralCode = updated.rows[0].referral_code;
    }

    // 3. Generate referral link
    const referralLink = `${process.env.APP_URL}?ref=${referralCode}`;

    return res.status(200).json({
      message: "Referral details fetched successfully",
      referral_code: referralCode,
      referral_link: referralLink,
    });
  } catch (err) {
    console.error("Referral Error:", err);
    return res.status(500).json({ message: "Internal server error." });
  }
};

// Create Agreement (CaseDock Integration)
export const createAgreement = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { payment_method, coupon_code } = req.body;

    if (!userId) {
      return res.status(400).json({ message: "User ID missing in token." });
    }

    // 🔐 BLOCK if payment not done (for PAY_DIRECTLY)
    if (payment_method === "PAY_DIRECTLY") {
      const paymentCheck = await pool.query(
        `SELECT * FROM tbl_dsa_payments 
       WHERE user_id = $1 
       AND status = 'PAID'
       ORDER BY created_at DESC 
       LIMIT 1`,
        [userId]
      );

      if (!paymentCheck.rows.length) {
        return res.status(400).json({
          message: "Payment not completed. Cannot create agreement.",
        });
      }
    }

    if (payment_method === "USE_COUPON" && !coupon_code) {
      return res.status(400).json({ message: "Coupon required" });
    }

    // 🔹 1. Fetch user
    const userQuery = `
      SELECT id, name, email, mobile, pan, entity_type, firm_type
      FROM tbl_registeredusers
      WHERE id = $1
      LIMIT 1;
    `;

    // 🔹 2. Fetch KYC
    const kycQuery = `SELECT * FROM tbl_dsa_kyc WHERE user_id = $1 LIMIT 1;`;

    const { rows: userRows } = await pool.query(userQuery, [userId]);
    const { rows: kycRows } = await pool.query(kycQuery, [userId]);

    if (userRows.length === 0) {
      return res.status(404).json({ message: "User not found." });
    }

    const user = userRows[0];
    const kyc = kycRows[0];

    // 🔹 3. Validate KYC
    if (!kyc || !kyc.kyc_completed) {
      return res.status(400).json({
        message: "KYC not completed. Agreement cannot be created.",
      });
    }

    // if (!kyc.aadhaar_verified) {
    //   return res.status(400).json({
    //     message: "Aadhaar not verified.",
    //   });
    // }

    // 🔹 Check if agreement already exists
    const existingAgreementQuery = `
      SELECT id 
      FROM tbl_dsa_agreements 
      WHERE user_id = $1 
      LIMIT 1;
      `;

    const { rows: existingAgreements } = await pool.query(existingAgreementQuery, [userId]);

    if (existingAgreements.length > 0) {
      return res.status(400).json({
        message: "Agreement already created for this user.",
      });
    }

    // 🔹 4. Extract Aadhaar Data
    const aadhaarData = kyc.aadhaar_kyc_data || {};
    const address = aadhaarData.address || {};

    if (!aadhaarData.full_address && !address) {
      return res.status(400).json({
        message: "Aadhaar address not available.",
      });
    }

    // ✅ Full address (best approach)
    const fullAddress = aadhaarData.full_address ||
      [
        address.house,
        address.street,
        address.landmark,
        address.vtc,
        address.subdistrict,
        address.district,
        address.state,
        address.country,
        address.pincode,
      ]
        .filter(Boolean)
        .join(", ");

    // 🔹 5. Calculate Age
    let age = "";
    if (aadhaarData.date_of_birth) {
      const [day, month, year] = aadhaarData.date_of_birth.split("-");
      const dob = new Date(`${year}-${month}-${day}`);
      const diff = Date.now() - dob.getTime();
      const ageDate = new Date(diff);
      age = Math.abs(ageDate.getUTCFullYear() - 1970);
    }

    // 🔹 6. Split Name
    const nameParts = user.name?.trim().split(" ") || [];
    const firstName = nameParts[0] || "-";
    const middleName = nameParts[1] || "-";
    const lastName = nameParts[2] || "-";

    const party_careoff = [middleName, lastName].filter(Boolean).join(" ") || "-";

    // 🔹 DEFAULT DATA BLOCKS =====================================================
    let individualData = {
      party_full_name: user.name || "-",
      party_pan: user.pan || "-",
      party_aadhaar: kyc.aadhaar_number || "-",
      party_age: age ? String(age) : "-",
      party_careoff: party_careoff || "-",
      party_address: kyc.current_address || fullAddress || "-",
    };

    let partnershipData = {
      ptnr_firm_name: "-",
      ptnr_firm_address: "-",
      ptnr_firm_pan: "-",

      ptnr_indv_name_1: "-",
      ptnr_indv_pan_1: "-",
      ptnr_indv_aadhaar_1: "-",
      ptnr_indv_age_1: "-",

      ptnr_indv_name_2: "-",
      ptnr_indv_pan_2: "-",
      ptnr_indv_aadhaar_2: "-",
      ptnr_indv_age_2: "-",
    };

    let companyData = {
      comp_name: "-",
      comp_registered_office: "-",
      comp_pan: "-",

      comp_indv_name_1: "-",
      comp_indv_aadhaar_1: "-",
      comp_indv_pan_1: "-",
      comp_indv_age_1: "-",

      comp_indv_name_2: "-",
      comp_indv_aadhaar_2: "-",
      comp_indv_pan_2: "-",
      comp_indv_age_2: "-",
    };

    // 🔹 PARTNERSHIP =====================================================
    if (user.entity_type === "Non-Individual" && user.firm_type === "PARTNERSHIP") {

      // 🔹 Individual block should be "-"
      individualData = {
        party_full_name: "-",
        party_pan: "-",
        party_aadhaar: "-",
        party_age: "-",
        party_careoff: "-",
        party_address: "-",
      };

      // 🔹 Fetch Partners
      const { rows: partners } = await pool.query(`
    SELECT * FROM tbl_partnership_partners
    WHERE user_id = $1 AND is_verified = true
    ORDER BY is_primary DESC, id ASC`,
        [userId]
      );

      if (!partners.length) {
        return res.status(400).json({
          message: "Partners not added",
        });
      }

      const p1 = partners[0] || {};
      const p2 = partners[1] || {};

      partnershipData = {
        // Firm Details
        ptnr_firm_name: user.name || "-",
        ptnr_firm_address: kyc.current_address || "-",
        ptnr_firm_pan: user.pan || "-",

        // Partner 1
        ptnr_indv_name_1: p1.full_name || "-",
        ptnr_indv_pan_1: p1.pan || "-",
        ptnr_indv_aadhaar_1: p1.aadhaar || "-",
        ptnr_indv_age_1: p1.age ? String(p1.age) : "-",

        // Partner 2
        ptnr_indv_name_2: p2.full_name || "-",
        ptnr_indv_pan_2: p2.pan || "-",
        ptnr_indv_aadhaar_2: p2.aadhaar || "-",
        ptnr_indv_age_2: p2.age ? String(p2.age) : "-",
      };
    }
    // 🔹 COMPANY / LLP / PVT LTD =====================================================
    else if (user.entity_type === "Non-Individual" && ["LLP", "PVT"].includes(user.firm_type)) {

      // 🔹 Individual block should be "-"
      individualData = {
        party_full_name: "-",
        party_pan: "-",
        party_aadhaar: "-",
        party_age: "-",
        party_careoff: "-",
        party_address: "-",
      };

      // 🔹 Partnership block should remain "-"
      partnershipData = {
        ptnr_firm_name: "-",
        ptnr_firm_address: "-",
        ptnr_firm_pan: "-",

        ptnr_indv_name_1: "-",
        ptnr_indv_pan_1: "-",
        ptnr_indv_aadhaar_1: "-",
        ptnr_indv_age_1: "-",

        ptnr_indv_name_2: "-",
        ptnr_indv_pan_2: "-",
        ptnr_indv_aadhaar_2: "-",
        ptnr_indv_age_2: "-",
      };

      // 🔹 Company Block
      companyData = {
        comp_name: user.name || "-",
        comp_registered_office: kyc.current_address || "-",
        comp_pan: user.pan || "-",

        // Director 1
        comp_indv_name_1: "-",
        comp_indv_aadhaar_1: "-",
        comp_indv_pan_1: "-",
        comp_indv_age_1: "-",

        // Director 2
        comp_indv_name_2: "-",
        comp_indv_aadhaar_2: "-",
        comp_indv_pan_2: "-",
        comp_indv_age_2: "-",
      };
    }

    // 🔹 7. Build Payload
    const payload = {
      request_book_uuid: process.env.CASE_DOCKER_UUID,
      name: `${user.name}`,
      initiator_email: "admin@infinityarthvishva.com",
      data: {
        party_data: {
          email: user.email,
          tax_id: "",
          party_id: "",
          call_code: 1,
          is_vendor: false,
          last_name: lastName,
          partyType: "Individual",
          first_name: firstName,

          homeAddress: {
            city: "N/A",
            state: 1,
            address: fullAddress,
            country: 1,
            pincode: 1,
            district: 1,
          },
          middle_name: middleName,
          phone_number: user.mobile,
          custom_field_data: {},
          associated_industry: 8,

          correspondenceAddress: {
            city: "N/A",
            state: 1,
            address: fullAddress,
            country: 1,
            pincode: 1,
            district: 1,
          },
        },
        // INDIVIDUAL 
        // party_full_name: nameParts,
        // party_pan: user.pan || "",
        // party_aadhaar: kyc.aadhaar_number || "",
        // party_age: age ? String(age) : "",
        // party_careoff: party_careoff,
        // party_address: fullAddress,

        // 🔹 INDIVIDUAL
        ...individualData,

        // 🔹 PARTNERSHIP
        ...partnershipData,

        // 🔹 COMPANY
        ...companyData,
      },
    };

    // 🔹 8. Call External API
    const response = await axios.post(
      `${process.env.CASE_DOCKER_URL}/external/playbook/requests/`,
      payload,
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.CASE_DOCKER_API_KEY}`,
        },
      }
    );
    // ✅ START TRANSACTION
    await pool.query("BEGIN");

    // 🔹 9. Save Agreement Record
    const agreementResult = await pool.query(
      `INSERT INTO tbl_dsa_agreements (user_id, external_uuid, status, payment_method)
        VALUES ($1, $2, $3, $4) RETURNING *`,
      [userId, response.data?.uuid || null, "created", payment_method]
    );

    const agreementId = agreementResult.rows[0].id;

    const dsa_payment = await pool.query(
      `UPDATE tbl_dsa_payments 
   SET agreement_id = $1 
   WHERE user_id = $2 
   AND status = 'PAID'
   AND agreement_id IS NULL`,
      [agreementId, userId]
    );

    // ✅ Coupon Update AFTER agreement
    if (payment_method === "USE_COUPON") {
      const dsaName = user.name || "NA";

      const updateCoupon = await pool.query(
        `UPDATE tbl_coupons
     SET status = 'USED',
         used_by = $1,
         used_at = CURRENT_TIMESTAMP,
         agreement_id = $2,
         dsa_user_id = $1,
         dsa_name_snapshot = $3
     WHERE coupon_code = $4
     AND status = 'UNUSED'
     RETURNING *`,
        [userId, agreementId, dsaName, coupon_code]
      );

      if (updateCoupon.rows.length === 0) {
        await pool.query("ROLLBACK");

        return res.status(409).json({
          message: "Coupon already used or invalid"
        });
      }

      const couponId = updateCoupon.rows[0].id;

      await pool.query(
        `INSERT INTO tbl_coupon_history 
     (coupon_id, action, performed_by, meta)
     VALUES ($1, 'USED', $2, $3)`,
        [
          couponId,
          userId,
          JSON.stringify({
            agreement_id: agreementId,
            coupon_code
          })
        ]
      );
    }

    // ✅ COMMIT
    await pool.query("COMMIT");

    // 🔹 10. Success Response
    return res.status(200).json({
      message: "Agreement created successfully",
      data: response.data,
    });

  } catch (error) {
    await pool.query("ROLLBACK");
    console.error("Agreement Error:", error?.response?.data || error.message);

    return res.status(500).json({
      message: "Failed to create agreement",
      error: error?.response?.data || error.message,
    });
  }
};

// Get My Referrals User
export const getMyReferrals = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(400).json({ message: "User ID missing in token." });
    }

    // 1️⃣ Pagination params (safe defaults)
    const limit = Math.min(parseInt(req.query.limit) || 10, 50); // max 50
    const offset = parseInt(req.query.offset) || 0;

    // 2️⃣ Query (only required fields)
    const query = `
      SELECT 
        id,
        name,
        email,
        mobile,
        city,
        state,
        date_joined
      FROM tbl_registeredusers
      WHERE referred_by_rm = $1
      ORDER BY date_joined DESC
      LIMIT $2 OFFSET $3;
    `;

    const dataPromise = pool.query(query, [userId, limit, offset]);

    // 3️⃣ Count query (parallel execution for speed)
    const countQuery = `
      SELECT COUNT(*) 
      FROM tbl_registeredusers 
      WHERE referred_by_rm = $1;
    `;

    const countPromise = pool.query(countQuery, [userId]);

    // 4️⃣ Run both queries in parallel
    const [dataResult, countResult] = await Promise.all([
      dataPromise,
      countPromise,
    ]);

    const total = parseInt(countResult.rows[0].count);

    return res.status(200).json({
      message: "Referred users fetched successfully",
      total_referrals: total,
      limit,
      offset,
      referrals: dataResult.rows,
    });

  } catch (err) {
    console.error("Get Referrals Error:", err);
    return res.status(500).json({ message: "Internal server error." });
  }
};

export const getCampaigns = async (req, res) => {
  try {
    const { category, subCategory } = req.query;

    let query = `SELECT * FROM tbl_marketing_campaigns WHERE 1=1`;
    const values = [];

    if (category) {
      values.push(category);
      query += ` AND category = $${values.length}`;
    }

    if (subCategory) {
      values.push(subCategory);
      query += ` AND sub_category = $${values.length}`;
    }

    query += ` ORDER BY created_at DESC`;

    const result = await pool.query(query, values);

    res.json(result.rows);

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const getDownloadUrl = async (req, res) => {
  try {
    const id = req.params.id;

    if (!id) {
      return res.status(400).json({ message: "Invalid Data" });
    }

    const result = await pool.query(
      `SELECT image_key FROM tbl_marketing_campaigns WHERE id = $1`,
      [id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        message: `Campaign not found for id ${id}`
      });
    }
    const key = result.rows[0].image_key;

    const url = s3.getSignedUrl("getObject", {
      Bucket: process.env.S3_BUCKET_NAME,
      Key: key,
      Expires: 300, // 5 min
    });

    res.json({ url });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const validateCoupon = async (req, res) => {
  try {
    const { coupon_code } = req.body;

    if (!coupon_code) {
      return res.status(400).json({
        message: "Coupon code is required"
      });
    }

    const query = `
      SELECT 
        c.id,
        c.coupon_code,
        c.status,
        c.created_at,

        b.id AS batch_id,
        b.batch_label,
        b.prefix

      FROM tbl_coupons c
      LEFT JOIN tbl_coupon_batches b ON c.batch_id = b.id
      WHERE c.coupon_code = $1
      LIMIT 1
    `;

    const { rows } = await pool.query(query, [coupon_code]);

    // ❌ Coupon not found
    if (rows.length === 0) {
      return res.status(404).json({
        valid: false,
        message: "Invalid coupon code"
      });
    }

    const coupon = rows[0];

    // ❌ Already used
    if (coupon.status === "USED") {
      return res.status(400).json({
        valid: false,
        message: "Coupon already used"
      });
    }

    // ❌ Expired (future ready)
    if (coupon.status === "EXPIRED") {
      return res.status(400).json({
        valid: false,
        message: "Coupon expired"
      });
    }

    // ✅ Valid coupon
    return res.status(200).json({
      valid: true,
    });

  } catch (error) {
    console.error("Validate Coupon Error:", error.message);

    return res.status(500).json({
      valid: false,
      message: "Failed to validate coupon",
      error: error.message
    });
  }
};

export const getPayoutGrids = async (req, res) => {
  try {
    const { mainCategory, subCategory } = req.query;

    let query = `SELECT * FROM tbl_payout_grid_structures WHERE 1=1`;
    const values = [];

    if (mainCategory) {
      values.push(mainCategory);
      query += ` AND main_category = $${values.length}`;
    }

    if (subCategory) {
      values.push(subCategory);
      query += ` AND sub_category = $${values.length}`;
    }

    query += ` ORDER BY created_at DESC`;

    const result = await pool.query(query, values);

    res.json(result.rows);

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const downloadPayoutGrid = async (req, res) => {
  try {
    const id = Number(req.params.id);

    const result = await pool.query(
      `SELECT file_key FROM tbl_payout_grid_structures WHERE id = $1`,
      [id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ message: "Not found" });
    }

    const key = result.rows[0].file_key;

    const url = s3.getSignedUrl("getObject", {
      Bucket: process.env.S3_BUCKET_NAME,
      Key: key,
      Expires: 300,
      ResponseContentDisposition: "attachment",
    });

    res.json({ url });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// RazorPay Payment Integration
export const createPaymentOrder = async (req, res) => {
  try {
    const userId = req.user.id;
    const amount = 590;

    // 🔹 GET USER PHONE
    // const userData = await pool.query(
    //   `SELECT mobile FROM tbl_registeredusers WHERE id = $1`,
    //   [userId]
    // );

    // const userPhone = userData.rows[0]?.mobile;

    // 🔹 CHECK EXISTING PAYMENT
    const existingPayment = await pool.query(
      `SELECT * FROM tbl_dsa_payments
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 1`,
      [userId]
    );

    if (existingPayment.rows.length) {
      const payment = existingPayment.rows[0];

      // ✅ ALREADY PAID
      if (payment.status === "PAID") {
        return res.status(400).json({
          success: false,
          message: "Payment already completed",
        });
      }
    }

    // ✅ ALWAYS CLEAN OLD CREATED ORDERS
    await pool.query(
      `UPDATE tbl_dsa_payments
   SET status = 'FAILED'
   WHERE user_id = $1
   AND status = 'CREATED'`,
      [userId]
    );

    // 🔹 CREATE RAZORPAY ORDER
    const razorpayOrder = await razorpay.orders.create({
      amount: amount * 100, // paisa
      currency: "INR",
      receipt: `receipt_${userId}_${Date.now()}`,
      notes: {
        user_id: String(userId),
        module: "DSA_AGREEMENT_PAYMENT",
      },
    });

    // 🔹 SAVE PAYMENT
    await pool.query(
      `INSERT INTO tbl_dsa_payments
      (
        user_id,
        cf_order_id,
        amount,
        currency,
        status,
        attempts,
        payment_gateway,
        metadata
      )
      VALUES ($1,$2,$3,$4,'CREATED',1,'RAZORPAY',$5)`,
      [
        userId,
        razorpayOrder.id,
        amount,
        razorpayOrder.currency,
        JSON.stringify({
          razorpay_order: razorpayOrder,
        }),
      ]
    );

    return res.json({
      success: true,
      order_id: razorpayOrder.id,
      amount,
      currency: razorpayOrder.currency,
      key: process.env.RAZORPAY_KEY_ID,
    });

  } catch (err) {
    console.error("RAZORPAY CREATE ORDER ERROR:", err);
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// Verify Razorpay Payment
export const verifyPayment = async (req, res) => {
  const client = await pool.connect();

  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: "Missing payment verification fields",
      });
    }

    // 🔹 VALIDATE SIGNATURE
    const generatedSignature = crypto.createHmac("sha256", process.env.RAZORPAY_SECRET_KEY).update(`${razorpay_order_id}|${razorpay_payment_id}`).digest("hex");

    if (generatedSignature !== razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment signature",
      });
    }

    // ✅ FETCH PAYMENT FROM RAZORPAY
    const razorpayPayment = await razorpay.payments.fetch(
      razorpay_payment_id
    );

    // ✅ VERIFY PAYMENT CAPTURED
    if (razorpayPayment.status !== "captured") {
      return res.status(400).json({
        success: false,
        message: "Payment not captured",
      });
    }

    // ✅ VERIFY ORDER MATCH
    if (razorpayPayment.order_id !== razorpay_order_id) {
      return res.status(400).json({
        success: false,
        message: "Order mismatch",
      });
    }

    // ✅ VERIFY AMOUNT
    const expectedAmount = 590 * 100;

    if (razorpayPayment.amount !== expectedAmount) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment amount",
      });
    }

    // ✅ VERIFY CURRENCY
    if (razorpayPayment.currency !== "INR") {
      return res.status(400).json({
        success: false,
        message: "Invalid payment currency",
      });
    }

    await client.query("BEGIN");

    // 🔹 LOCK ROW
    const paymentRes = await client.query(
      `SELECT * FROM tbl_dsa_payments
       WHERE cf_order_id = $1
       FOR UPDATE`,
      [razorpay_order_id]
    );

    if (!paymentRes.rows.length) {
      throw new Error("Payment not found");
    }

    const payment = paymentRes.rows[0];

    // ✅ ALREADY PAID
    if (payment.status === "PAID") {
      await client.query("COMMIT");

      return res.json({
        success: true,
        message: "Payment already processed",
      });
    }

    // 🔹 UPDATE PAYMENT
    await client.query(
      `UPDATE tbl_dsa_payments
       SET
         cf_payment_id = $1,
         cf_signature = $2,
         status = 'PAID',
         paid_at = NOW(),
         metadata = $3
       WHERE cf_order_id = $4`,
      [
        razorpay_payment_id,
        razorpay_signature,
        JSON.stringify({
          gateway: "RAZORPAY",
          payment: razorpayPayment,
        }),
        razorpay_order_id,
      ]
    );

    await client.query("COMMIT");

    return res.json({
      success: true,
      message: "Payment verified successfully",
    });

  } catch (err) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error(
        "ROLLBACK ERROR:",
        rollbackError
      );
    }

    console.error(
      "VERIFY PAYMENT ERROR:",
      err
    );

    return res.status(500).json({
      success: false,
      message: err.message,
    });

  } finally {
    client.release();
  }
};

// Mark Payment as Failed
export const markPaymentFailed = async (req, res) => {
  try {
    const { order_id } = req.body;

    await pool.query(
      `UPDATE tbl_dsa_payments
       SET status = 'FAILED'
       WHERE cf_order_id = $1 AND status = 'CREATED'`,
      [order_id]
    );

    return res.json({
      success: true,
    });

  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

//? CashFree Payment Integration
// export const createPaymentOrder = async (req, res) => {
//   try {
//     const userId = req.user.id;
//     const amount = 590;

//     const userData = `select mobile from tbl_registeredusers where id = $1`;
//     const { rows } = await pool.query(userData, [userId]);
//     const userPhone = rows[0]?.mobile;

//     // 🔹 CHECK EXISTING PAYMENT
//     const existingPayment = await pool.query(
//       `SELECT * FROM tbl_dsa_payments
//        WHERE user_id = $1
//        ORDER BY created_at DESC
//        LIMIT 1`,
//       [userId]
//     );

//     if (existingPayment.rows.length) {
//       const payment = existingPayment.rows[0];

//       // ✅ CASE 1: ALREADY PAID
//       if (payment.status === "PAID") {
//         return res.status(400).json({
//           message: "Payment already completed"
//         });
//       }

//       // ✅ CASE 2: CREATED → REUSE
//       if (payment.status === "CREATED") {
//         await pool.query(
//           `UPDATE tbl_dsa_payments
//            SET attempts = attempts + 1
//            WHERE id = $1`,
//           [payment.id]
//         );

//         return res.json({
//           order_id: payment.cf_order_id,
//           orderToken: payment.cf_order_token,
//         });
//       }
//       // ✅ CASE 3: FAILED → CREATE NEW ORDER
//     }

//     const order_id = `order_${userId}_${Date.now()}`;

//     const response = await axios.post(
//       `${process.env.CASHFREE_BASE_URL}/orders`,
//       {
//         order_id: order_id,
//         order_amount: amount,
//         order_currency: "INR",
//         customer_details: {
//           customer_id: String(userId),
//           customer_email: req.user.email,
//           customer_phone: userPhone,
//         },
//       },
//       {
//         headers: {
//           "x-client-id": process.env.CASHFREE_APP_ID,
//           "x-client-secret": process.env.CASHFREE_SECRET_KEY,
//           "x-api-version": "2025-01-01",
//         },
//       }
//     );

//     // 3. Save to Database
//     await pool.query(
//       `INSERT INTO tbl_dsa_payments
//        (user_id, cf_order_id, cf_order_token, amount, status, attempts)
//        VALUES ($1,$2,$3,$4,'CREATED', 1)`,
//       [userId, order_id, response.data.payment_session_id, amount]
//     );

//     return res.json({
//       order_id: order_id,
//       orderToken: response.data.payment_session_id,
//     });

//   } catch (err) {
//     if (err.response) {
//       console.error("CASHFREE API ERROR:", err.response.data);
//       return res.status(err.response.status).json({
//         error: err.response.data.message || "Cashfree API Error"
//       });
//     }
//     return res.status(500).json({ error: err.message });
//   }
// };

//? CashFree Payment Verification
// export const verifyPayment = async (req, res) => {
//   const client = await pool.connect();

//   try {
//     const { order_id } = req.params;

//     // 🔐 VERIFY FROM CASHFREE API
//     const response = await axios.get(
//       `${process.env.CASHFREE_BASE_URL}/orders/${order_id}/payments`,
//       {
//         headers: {
//           "x-api-version": "2025-01-01",
//           "x-client-id": process.env.CASHFREE_APP_ID,
//           "x-client-secret": process.env.CASHFREE_SECRET_KEY,
//         },
//       }
//     );

//     const payments = response.data;

//     // const successfulPayment = payments.find(
//     //   (p) => p.payment_status === "SUCCESS"
//     // );
//     const successfulPayment = payments
//       .filter(p => p.payment_status === "SUCCESS")
//       .sort((a, b) => new Date(b.payment_time) - new Date(a.payment_time))[0];

//     if (!successfulPayment) {
//       return res.status(400).json({ error: "Payment not successful" });
//     }

//     await client.query("BEGIN");

//     const paymentRes = await client.query(
//       `SELECT * FROM tbl_dsa_payments
//        WHERE cf_order_id=$1 FOR UPDATE`,
//       [order_id]
//     );

//     if (!paymentRes.rows.length) {
//       throw new Error("Payment not found");
//     }

//     const payment = paymentRes.rows[0];

//     if (payment.status === "PAID") {
//       await client.query("COMMIT");
//       return res.json({ message: "Already processed" });
//     }

//     // ✅ mark paid
//     // await client.query(
//     //   `UPDATE tbl_dsa_payments
//     //    SET cf_payment_id = $1,
//     //        status = 'PAID',
//     //        paid_at = NOW()
//     //    WHERE cf_order_id=$2`,
//     //   [successfulPayment.cf_payment_id, order_id]
//     // );
//     await client.query(
//       `UPDATE tbl_dsa_payments
//       SET cf_payment_id = $1,
//        status = 'PAID',
//        paid_at = $2,
//        metadata = $3
//       WHERE cf_order_id = $4`,
//       [
//         successfulPayment.cf_payment_id,
//         successfulPayment.payment_completion_time,
//         JSON.stringify({
//           payment_group: successfulPayment.payment_group,
//           payment_method: successfulPayment.payment_method,
//           payment_message: successfulPayment.payment_message,
//           bank_reference: successfulPayment.bank_reference,
//           error_details: successfulPayment.error_details,
//           gateway: successfulPayment.payment_gateway_details
//         }),
//         order_id
//       ]
//     );
//     await client.query("COMMIT");

//     return res.json({
//       success: true,
//       message: "Payment verified successfully"
//     });

//   } catch (err) {
//     await client.query("ROLLBACK");

//     return res.status(500).json({
//       success: false,
//       error: err.message
//     });
//   } finally {
//     client.release();
//   }
// };