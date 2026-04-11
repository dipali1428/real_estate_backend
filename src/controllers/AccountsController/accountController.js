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
      data: result.rows
    });

  } catch (error) {
    console.error("Get DSA KYC Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch DSA KYC data"
    });

  }
};