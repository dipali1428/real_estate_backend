import pool from "../../config/db.js";
import bcrypt from "bcrypt";

// 🔹 GET DEPARTMENT HEAD PROFILE
export const getDeptHeadProfile = async (req, res) => {
  try {
    const userId = req.user?.id;
    const userRole = req.user?.role;

    // 🔐 Role check
    if (!userRole || userRole !== "DEPARTMENTHEAD") {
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
      WHERE id = $1 AND role = 'DEPARTMENTHEAD'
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

export const updateDepartmentProfile = async (req, res) => {
  try {
    const userId = req.user?.id;
    const userRole = req.user?.role;

    if (!userRole || userRole !== "DEPARTMENTHEAD") {
      return res.status(403).json({
        success: false,
        message: "Access denied.",
      });
    }

    const { email, mobile, password } = req.body;

    if (!email || !mobile) {
      return res.status(400).json({
        success: false,
        message: "Email and Mobile are required.",
      });
    }

    let hashedPassword = null;

    if (password && password.trim() !== "") {
      hashedPassword = await bcrypt.hash(password, 10);
    }

    const query = `
      UPDATE tbl_registeredusers
      SET 
        email = $1,
        mobile = $2,
        ${hashedPassword ? "password = $3," : ""}
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ${hashedPassword ? "$4" : "$3"}
      RETURNING id, name, email, mobile, role;
    `;

    const params = hashedPassword
      ? [email, mobile, hashedPassword, userId]
      : [email, mobile, userId];

    const { rows } = await pool.query(query, params);

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      user: rows[0],
    });
  } catch (err) {
    console.error("Update Admin Profile Error:", err);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};

// 🔹 GET RM LIST UNDER DEPARTMENT HEAD
export const getRMList = async (req, res) => {
  try {
    const userId = req.user?.id;
    const userRole = req.user?.role;

    // 🔐 Only Department Head allowed
    if (!userRole || userRole !== "DEPARTMENTHEAD") {
      return res.status(403).json({
        success: false,
        message: "Access denied.",
      });
    }

    // 1️⃣ Get department of logged-in Department Head
    const deptQuery = `
      SELECT department
      FROM tbl_registeredusers
      WHERE id = $1 AND role = 'DEPARTMENTHEAD'
      LIMIT 1;
    `;

    const deptResult = await pool.query(deptQuery, [userId]);

    if (deptResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Department Head not found.",
      });
    }

    const department = deptResult.rows[0].department;

    // 2️⃣ Get RM list under same department
    const rmQuery = `
      SELECT
        id,
        name,
        email,
        mobile,
        department,
        sub_category,
        city,
        date_joined
      FROM tbl_registeredusers
      WHERE role = 'RM'
        AND department = $1
      ORDER BY date_joined DESC;
    `;

    const { rows } = await pool.query(rmQuery, [department]);

    return res.status(200).json({
      success: true,
      message: "RM list fetched successfully.",
      total: rows.length,
      rms: rows,
    });
  } catch (error) {
    console.error("Get RM List Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};

// 🔹 GET DEPARTMENT-WISE REFERRAL LEADS
export const getDepartmentHeadReferralLeads = async (req, res) => {
  try {
    const userId = req.user?.id;
    const role = req.user?.role;

    if (!userId || role !== "DEPARTMENTHEAD") {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    // 1️⃣ Get Department of Department Head
    const deptRes = await pool.query(
      `
      SELECT department
      FROM tbl_registeredusers
      WHERE id = $1
      `,
      [userId]
    );

    if (deptRes.rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Department not found",
      });
    }

    const department = deptRes.rows[0].department;

    // 2️⃣ Fetch Leads of that Department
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
    rl.created_at,

    dsa.id     AS dsa_id,
    dsa.name   AS dsa_name,
    dsa.adv_id AS dsa_adv_id,
    dsa.mobile AS dsa_mobile,

    assigned_rm.id   AS assigned_rm_id,
    assigned_rm.name AS assigned_rm_name,
    assigned_rm.department AS assigned_rm_department,
    assigned_rm.sub_category AS assigned_rm_sub_category

  FROM tbl_referral_leads rl

  JOIN tbl_registeredusers dsa
    ON dsa.id = rl.dsa_id

  JOIN tbl_registeredusers assigned_rm
    ON assigned_rm.id = rl.assigned_rm_id

  WHERE assigned_rm.department = $1
  ORDER BY rl.created_at DESC;
    `;

    const { rows } = await pool.query(query, [department]);

    return res.status(200).json({
      success: true,
      department,
      count: rows.length,
      leads: rows,
    });
  } catch (error) {
    console.error("Department Head Leads Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// 🔹 GET DEPARTMENT-WISE CUSTOMER DETAIL LEADS (DEPARTMENT HEAD)
export const getDepartmentHeadCustomerDetailLeads = async (req, res) => {
  try {
    const userId = req.user?.id;
    const role = req.user?.role;

    if (!userId || role !== "DEPARTMENTHEAD") {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    // 1️⃣ Get Department of Department Head
    const deptRes = await pool.query(
      `
      SELECT department
      FROM tbl_registeredusers
      WHERE id = $1
      `,
      [userId]
    );

    if (deptRes.rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Department not found",
      });
    }

    const department = deptRes.rows[0].department;

    // 2️⃣ Fetch Customer Detail Leads of that Department
    const query = `
      SELECT
        cl.id,
        cl.customer_detail_lead_id,
        cl.lead_name,
        cl.contact_number,
        cl.email,
        cl.department,
        cl.product_type,
        cl.sub_category,
        cl.status,
        cl.created_at,

        -- 🔹 CUSTOMER DETAILS
        c.id     AS customer_id,
        c.name   AS customer_name,
        c.mobile AS customer_mobile,
        c.email  AS customer_email,

        -- 🔹 ASSIGNED RM DETAILS
        rm.id     AS assigned_rm_id,
        rm.name   AS assigned_rm_name,
        rm.department AS assigned_rm_department,
        rm.sub_category AS assigned_rm_sub_category

      FROM tbl_customer_detail_leads cl

      JOIN tbl_customers c
        ON c.id = cl.customer_id

      LEFT JOIN tbl_registeredusers rm
        ON rm.id = cl.rm_id

      WHERE
        LOWER(TRIM(cl.department)) = LOWER(TRIM($1))

      ORDER BY cl.created_at DESC
    `;

    const { rows } = await pool.query(query, [department]);

    return res.status(200).json({
      success: true,
      department,
      count: rows.length,
      leads: rows,
    });
  } catch (error) {
    console.error("Department Head Customer Detail Leads Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
