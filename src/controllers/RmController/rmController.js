import pool from "../../config/db.js";

// 🔹 GET REFERRAL LEADS
export const getReferralLeads = async (req, res) => {
  try {
    const userId = req.user.id;
    const role = req.user.role;

    let query = `
      SELECT 
        rl.id,
        rl.lead_name,
        rl.contact_number,
        rl.department,
        rl.sub_category,
        rl.email,
        rl.notes,
        rl.status,
        rl.created_at,

        dsa.id   AS dsa_id,
        dsa.name AS dsa_name,
        dsa.adv_id AS dsa_adv_id,

        rm.id    AS rm_id,
        rm.name  AS rm_name,
        rm.referral_code AS rm_referral_code

      FROM tbl_referral_leads rl
      JOIN tbl_registeredusers dsa ON rl.dsa_id = dsa.id
      LEFT JOIN tbl_registeredusers rm ON rl.rm_id = rm.id
    `;

    const params = [];

    // 🔐 Role-based filtering
    if (role === "DSA") {
      query += ` WHERE rl.dsa_id = $1 `;
      params.push(userId);
    } else if (role === "RM") {
      query += ` WHERE rl.rm_id = $1 `;
      params.push(userId);
    }

    // ADMIN → no filter

    query += ` ORDER BY rl.created_at DESC `;

    const { rows } = await pool.query(query, params);

    return res.status(200).json({
      success: true,
      count: rows.length,
      leads: rows,
    });
  } catch (error) {
    console.error("Get Referral Leads Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// 🔹 GET DSAs REGISTERED VIA RM REFERRAL CODE
export const getReferredDSAs = async (req, res) => {
  try {
    const userId = req.user.id;
    const role = req.user.role;

    if (!["ADMIN", "RM"].includes(role)) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    let query = `
      SELECT
        dsa.id,
        dsa.adv_id,
        dsa.name,
        dsa.email,
        dsa.mobile,
        dsa.city,
        dsa.head,
        dsa.category,
        dsa.date_joined,

        rm.id AS rm_id,
        rm.name AS rm_name,
        rm.referral_code AS rm_referral_code

      FROM tbl_registeredusers dsa
      JOIN tbl_registeredusers rm
        ON dsa.referred_by_rm = rm.id

      WHERE dsa.role = 'DSA'
    `;

    const params = [];

    // 🔐 RM sees only their DSAs
    if (role === "RM") {
      query += ` AND dsa.referred_by_rm = $1 `;
      params.push(userId);
    }

    query += ` ORDER BY dsa.date_joined DESC `;

    const { rows } = await pool.query(query, params);

    return res.status(200).json({
      success: true,
      count: rows.length,
      dsas: rows,
    });
  } catch (error) {
    console.error("Get Referred DSAs Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// 🔹 GET LEAD MANAGER PROFILE
export const getRMProfile = async (req, res) => {
  try {
    const userId = req.user?.id;
    const userRole = req.user?.role;

    // 🔐 Role check
    if (!userRole || userRole !== "RM") {
      return res.status(403).json({
        success: false,
        message: "Access denied.",
      });
    }

    const query = `
      SELECT 
        id,
        adv_id,
        name,
        email,
        mobile,
        role,
        department,
        sub_category,
        referral_code,
        city,
        date_joined,
        updated_at
      FROM tbl_registeredusers
      WHERE id = $1 AND role = 'RM'
      LIMIT 1;
    `;

    const { rows } = await pool.query(query, [userId]);

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "RM profile not found.",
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
