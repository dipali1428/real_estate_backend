import pool from "../../config/db.js";

export const getBranchDSAs = async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId)
            return res.status(400).json({ message: "User ID missing in token." });

        const userQuery = `
        SELECT branch_id 
        FROM tbl_registeredusers 
        WHERE id = $1
        LIMIT 1;
        `;

        const userResult = await pool.query(userQuery, [userId]);

        if (userResult.rows.length === 0)
            return res.status(404).json({ message: "User not found." });

        const branchId = userResult.rows[0].branch_id;

        const dsaQuery = `
        SELECT id, name, email, mobile 
        FROM tbl_registeredusers 
        WHERE branch_id = $1 AND role = 'DSA';
        `;

        const { rows } = await pool.query(dsaQuery, [branchId]);

        return res.status(200).json({
            message: "Branch DSAs fetched successfully.",
            data: rows,
        });

    } catch (err) {
        console.error("Get Branch DSAs Error:", err);
        return res.status(500).json({ message: "Internal server error." });
    }
};

export const getBranchLeads = async (req, res) => {
    try {
        const userId = req.user?.id;

        if (!userId)
            return res.status(400).json({ message: "User ID missing in token." });

        const userQuery = `
      SELECT branch_id 
      FROM tbl_registeredusers 
      WHERE id = $1
      LIMIT 1;
    `;

        const userResult = await pool.query(userQuery, [userId]);

        if (userResult.rows.length === 0)
            return res.status(404).json({ message: "User not found." });

        const branchId = userResult.rows[0].branch_id;

        const leadsQuery = `
      SELECT * 
      FROM tbl_detail_leads 
      WHERE branch_id = $1;
    `;

        const { rows } = await pool.query(leadsQuery, [branchId]);

        return res.status(200).json({
            message: "Branch leads fetched successfully.",
            data: rows,
        });

    } catch (err) {
        console.error("Get Branch Leads Error:", err);
        return res.status(500).json({ message: "Internal server error." });
    }
};