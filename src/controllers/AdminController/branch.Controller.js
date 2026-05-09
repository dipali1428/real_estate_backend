import pool from "../../config/db.js";

// 🔹 GET ALL BRANCHES
export const getBranches = async (req, res) => {
    try {
        const query = `
      SELECT id, name, city, state, created_at
      FROM tbl_branches
      ORDER BY created_at DESC; 
    `;

        const { rows } = await pool.query(query);

        return res.status(200).json({
            message: "Branches fetched successfully.",
            data: rows,
        });

    } catch (err) {
        console.error("Get Branches Error:", err);
        return res.status(500).json({ message: "Internal server error." });
    }
};

// 🔹 GET SINGLE BRANCH
export const getBranchById = async (req, res) => {
    try {
        const { id } = req.params;

        const query = `
      SELECT id, name, city, state, created_at
      FROM tbl_branches
      WHERE id = $1;
    `;

        const { rows } = await pool.query(query, [id]);

        if (rows.length === 0) {
            return res.status(404).json({ message: "Branch not found." });
        }

        return res.status(200).json({
            message: "Branch fetched successfully.",
            data: rows[0],
        });

    } catch (err) {
        console.error("Get Branch By ID Error:", err);
        return res.status(500).json({ message: "Internal server error." });
    }
};

// 🔹 CREATE BRANCH
export const createBranch = async (req, res) => {
    try {
        const { name, city, state } = req.body;

        // 🔸 Validation
        if (!name) {
            return res.status(400).json({ message: "Branch name is required." });
        }

        const query = `
      INSERT INTO tbl_branches (name, city, state)
      VALUES ($1, $2, $3)
      RETURNING id, name, city, state, created_at;
    `;

        const { rows } = await pool.query(query, [name, city, state]);

        return res.status(201).json({
            message: "Branch created successfully.",
            data: rows[0],
        });

    } catch (err) {
        console.error("Create Branch Error:", err);
        return res.status(500).json({ message: "Internal server error." });
    }
};

// 🔹 UPDATE BRANCH
export const updateBranch = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, city, state } = req.body;

        const checkQuery = `SELECT id FROM tbl_branches WHERE id = $1`;
        const checkResult = await pool.query(checkQuery, [id]);

        if (checkResult.rows.length === 0) {
            return res.status(404).json({ message: "Branch not found." });
        }

        const updateQuery = `
      UPDATE tbl_branches
      SET name = $1,
          city = $2,
          state = $3
      WHERE id = $4
      RETURNING id, name, city, state, created_at;
    `;

        const { rows } = await pool.query(updateQuery, [
            name,
            city,
            state,
            id,
        ]);

        return res.status(200).json({
            message: "Branch updated successfully.",
            data: rows[0],
        });

    } catch (err) {
        console.error("Update Branch Error:", err);
        return res.status(500).json({ message: "Internal server error." });
    }
};

// 🔹 DELETE BRANCH
export const deleteBranch = async (req, res) => {
    try {
        const { id } = req.params;

        const checkQuery = `SELECT id FROM tbl_branches WHERE id = $1`;
        const checkResult = await pool.query(checkQuery, [id]);

        if (checkResult.rows.length === 0) {
            return res.status(404).json({ message: "Branch not found." });
        }

        await pool.query(`DELETE FROM tbl_branches WHERE id = $1`, [id]);

        return res.status(200).json({
            message: "Branch deleted successfully.",
        });

    } catch (err) {
        console.error("Delete Branch Error:", err);
        return res.status(500).json({ message: "Internal server error." });
    }
};

// 🔹 GET UNASSIGNED Branch DSAs
export const getUnassignedDSAs = async (req, res) => {
    try {

        // 🔹 Pagination Params
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;

        // 🔹 Prevent invalid values
        const validatedLimit = Math.min(Math.max(limit, 1), 100);
        const offset = (page - 1) * validatedLimit;

        // 🔹 Search Support
        const search = req.query.search?.trim() || "";

        // 🔹 Count Query
        const countQuery = `
            SELECT COUNT(*) AS total
            FROM tbl_registeredusers
            WHERE role = 'DSA'
            AND branch_id IS NULL
            AND (
                name ILIKE $1
                OR email ILIKE $1
                OR mobile ILIKE $1
                OR adv_id ILIKE $1
            );
        `;

        const countResult = await pool.query(countQuery, [`%${search}%`]);

        const totalRecords = parseInt(countResult.rows[0].total);

        // 🔹 Main Query
        const query = `
            SELECT
                id,
                adv_id,
                name,
                email,
                mobile,
                city,
                state,
                date_joined
            FROM tbl_registeredusers
            WHERE role = 'DSA'
            AND branch_id IS NULL
            AND (
                name ILIKE $1
                OR email ILIKE $1
                OR mobile ILIKE $1
                OR adv_id ILIKE $1
            )
            ORDER BY date_joined DESC
            LIMIT $2 OFFSET $3;
        `;

        const { rows } = await pool.query(query, [
            `%${search}%`,
            validatedLimit,
            offset,
        ]);

        return res.status(200).json({
            message: "Unassigned DSAs fetched successfully.",

            pagination: {
                total_records: totalRecords,
                current_page: page,
                per_page: validatedLimit,
                total_pages: Math.ceil(totalRecords / validatedLimit),
                has_next_page: offset + validatedLimit < totalRecords,
                has_previous_page: page > 1,
            },

            data: rows,
        });

    } catch (err) {

        console.error("Get Unassigned DSAs Error:", err);

        return res.status(500).json({
            message: "Internal server error.",
        });
    }
};

// 🔹 GET DSAs BY BRANCH
export const getDSAsByBranch = async (req, res) => {
    try {

        const { branch_id } = req.params;

        const query = `
      SELECT id, name, email, mobile
      FROM tbl_registeredusers
      WHERE branch_id = $1
      AND role = 'DSA'
      ORDER BY name ASC;
    `;

        const { rows } = await pool.query(query, [branch_id]);

        return res.status(200).json({
            message: "Branch DSAs fetched successfully.",
            data: rows,
        });

    } catch (err) {
        console.error("Get Branch DSAs Error:", err);

        return res.status(500).json({
            message: "Internal server error.",
        });
    }
};

// 🔹 GET ALL BRANCHES
export const getAllBranches = async (req, res) => {
    try {

        // 🔹 Pagination Params
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;

        // 🔹 Prevent invalid values
        const validatedLimit = Math.min(Math.max(limit, 1), 100);
        const offset = (page - 1) * validatedLimit;

        // 🔹 Search Support
        const search = req.query.search?.trim() || "";

        // 🔹 Count Query
        const countQuery = `
            SELECT COUNT(*) AS total
            FROM tbl_branches
            WHERE
                name ILIKE $1
                OR city ILIKE $1
                OR state ILIKE $1;
        `;

        const countResult = await pool.query(countQuery, [`%${search}%`]);

        const totalRecords = parseInt(countResult.rows[0].total);

        // 🔹 Main Query
        const query = `
            SELECT
                b.id,
                b.name,
                b.city,
                b.state,
                b.created_at,

                COUNT(u.id) FILTER (
                    WHERE u.role = 'DSA'
                ) AS total_dsas

            FROM tbl_branches b

            LEFT JOIN tbl_registeredusers u
                ON u.branch_id = b.id

            WHERE
                b.name ILIKE $1
                OR b.city ILIKE $1
                OR b.state ILIKE $1

            GROUP BY b.id

            ORDER BY b.created_at DESC

            LIMIT $2 OFFSET $3;
        `;

        const { rows } = await pool.query(query, [
            `%${search}%`,
            validatedLimit,
            offset,
        ]);

        return res.status(200).json({
            message: "Branches fetched successfully.",

            pagination: {
                total_records: totalRecords,
                current_page: page,
                per_page: validatedLimit,
                total_pages: Math.ceil(totalRecords / validatedLimit),
                has_next_page: offset + validatedLimit < totalRecords,
                has_previous_page: page > 1,
            },

            total: rows.length,

            data: rows,
        });

    } catch (err) {

        console.error("Get All Branches Error:", err);

        return res.status(500).json({
            message: "Internal server error.",
        });
    }
};

// 🔹 ASSIGN DSAs TO BRANCH
export const assignDSAsToBranch = async (req, res) => {
    try {
        const { branch_id, dsa_ids } = req.body;

        // 🔸 Validation
        if (!branch_id) {
            return res.status(400).json({
                message: "Branch ID is required.",
            });
        }

        if (!Array.isArray(dsa_ids) || dsa_ids.length === 0) {
            return res.status(400).json({
                message: "dsa_ids must be a non-empty array.",
            });
        }

        // 🔹 Check branch exists
        const branchQuery = `
      SELECT id, name
      FROM tbl_branches
      WHERE id = $1
      LIMIT 1;
    `;

        const branchResult = await pool.query(branchQuery, [branch_id]);

        if (branchResult.rows.length === 0) {
            return res.status(404).json({
                message: "Branch not found.",
            });
        }

        // 🔹 Validate DSAs
        const dsaQuery = `
      SELECT id
      FROM tbl_registeredusers
      WHERE id = ANY($1)
      AND role = 'DSA';
    `;

        const dsaResult = await pool.query(dsaQuery, [dsa_ids]);

        const validDSAIds = dsaResult.rows.map((d) => d.id);

        if (validDSAIds.length === 0) {
            return res.status(404).json({
                message: "No valid DSA users found.",
            });
        }

        // 🔹 Update branch_id
        const updateQuery = `
      UPDATE tbl_registeredusers
      SET branch_id = $1,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ANY($2)
      AND role = 'DSA'
      RETURNING id, name, email, mobile, branch_id;
    `;

        const updateResult = await pool.query(updateQuery, [branch_id, validDSAIds]);

        return res.status(200).json({
            message: "DSAs assigned to branch successfully.",
            data: updateResult.rows,
        });

    } catch (err) {
        console.error("Assign DSAs To Branch Error:", err);

        return res.status(500).json({
            message: "Internal server error.",
        });
    }
};

// 🔹 GET ASSIGNED DSAs WITH BRANCH DETAILS
export const getAssignedDSAs = async (req, res) => {
    try {

        // 🔹 Pagination Params
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;

        // 🔹 Prevent invalid values
        const validatedLimit = Math.min(Math.max(limit, 1), 100);
        const offset = (page - 1) * validatedLimit;

        // 🔹 Search Support
        const search = req.query.search?.trim() || "";

        // 🔹 Count Query
        const countQuery = `
            SELECT COUNT(*) AS total

            FROM tbl_registeredusers u

            INNER JOIN tbl_branches b
                ON b.id = u.branch_id

            WHERE u.role = 'DSA'
            AND (
                u.name ILIKE $1
                OR u.email ILIKE $1
                OR u.mobile ILIKE $1
                OR u.adv_id ILIKE $1
                OR b.name ILIKE $1
                OR b.city ILIKE $1
            );
        `;

        const countResult = await pool.query(countQuery, [`%${search}%`]);

        const totalRecords = parseInt(countResult.rows[0].total);

        // 🔹 Main Query
        const query = `
            SELECT
                u.id,
                u.adv_id,
                u.name,
                u.email,
                u.mobile,
                u.city,
                u.state,
                u.date_joined,

                b.id AS branch_id,
                b.name AS branch_name,
                b.city AS branch_city,
                b.state AS branch_state

            FROM tbl_registeredusers u

            INNER JOIN tbl_branches b
                ON b.id = u.branch_id

            WHERE u.role = 'DSA'
            AND (
                u.name ILIKE $1
                OR u.email ILIKE $1
                OR u.mobile ILIKE $1
                OR u.adv_id ILIKE $1
                OR b.name ILIKE $1
                OR b.city ILIKE $1
            )

            ORDER BY u.updated_at DESC

            LIMIT $2 OFFSET $3;
        `;

        const { rows } = await pool.query(query, [
            `%${search}%`,
            validatedLimit,
            offset,
        ]);

        return res.status(200).json({
            message: "Assigned DSAs fetched successfully.",

            pagination: {
                total_records: totalRecords,
                current_page: page,
                per_page: validatedLimit,
                total_pages: Math.ceil(totalRecords / validatedLimit),
                has_next_page: offset + validatedLimit < totalRecords,
                has_previous_page: page > 1,
            },

            total: rows.length,

            data: rows,
        });

    } catch (err) {

        console.error("Get Assigned DSAs Error:", err);

        return res.status(500).json({
            message: "Internal server error.",
        });
    }
};

// 🔹 CHANGE DSA BRANCH
export const changeDSABranch = async (req, res) => {
    try {

        const { dsa_id, branch_id } = req.body;

        // 🔹 Validation
        if (!dsa_id || !branch_id) {
            return res.status(400).json({
                message: "dsa_id and branch_id are required.",
            });
        }

        // 🔹 Check DSA Exists
        const dsaQuery = `
            SELECT id, name, role
            FROM tbl_registeredusers
            WHERE id = $1
            LIMIT 1;
        `;

        const dsaResult = await pool.query(dsaQuery, [dsa_id]);

        if (dsaResult.rows.length === 0) {
            return res.status(404).json({
                message: "DSA not found.",
            });
        }

        if (dsaResult.rows[0].role !== "DSA") {
            return res.status(400).json({
                message: "User is not a DSA.",
            });
        }

        // 🔹 Check Branch Exists
        const branchQuery = `
            SELECT id, name
            FROM tbl_branches
            WHERE id = $1
            LIMIT 1;
        `;

        const branchResult = await pool.query(branchQuery, [branch_id]);

        if (branchResult.rows.length === 0) {
            return res.status(404).json({
                message: "Branch not found.",
            });
        }

        // 🔹 Update Branch
        const updateQuery = `
            UPDATE tbl_registeredusers
            SET
                branch_id = $1,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $2

            RETURNING
                id,
                adv_id,
                name,
                email,
                mobile,
                branch_id;
        `;

        const updateResult = await pool.query(updateQuery, [
            branch_id,
            dsa_id,
        ]);

        return res.status(200).json({
            message: "DSA branch updated successfully.",
            data: updateResult.rows[0],
        });

    } catch (err) {

        console.error("Change DSA Branch Error:", err);

        return res.status(500).json({
            message: "Internal server error.",
        });
    }
};

// 🔹 ASSIGN BRANCH TO BRANCH ROLE USER
export const assignBranchToBranchUser = async (req, res) => {
    try {

        const { user_id, branch_id } = req.body;

        // 🔹 Validation
        if (!user_id || !branch_id) {
            return res.status(400).json({
                message: "user_id and branch_id are required.",
            });
        }

        // 🔹 Check User Exists
        const userQuery = `
            SELECT
                id,
                name,
                email,
                role,
                branch_id
            FROM tbl_registeredusers
            WHERE id = $1
            LIMIT 1;
        `;

        const userResult = await pool.query(userQuery, [user_id]);

        if (userResult.rows.length === 0) {
            return res.status(404).json({
                message: "User not found.",
            });
        }

        const user = userResult.rows[0];

        // 🔹 Only BRANCH role allowed
        if (user.role !== "BRANCH") {
            return res.status(400).json({
                message: "Only BRANCH role users can be assigned.",
            });
        }

        // 🔹 Check Branch Exists
        const branchQuery = `
            SELECT id, name
            FROM tbl_branches
            WHERE id = $1
            LIMIT 1;
        `;

        const branchResult = await pool.query(branchQuery, [branch_id]);

        if (branchResult.rows.length === 0) {
            return res.status(404).json({
                message: "Branch not found.",
            });
        }

        // 🔹 Update User Branch
        const updateQuery = `
            UPDATE tbl_registeredusers
            SET
                branch_id = $1,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $2

            RETURNING
                id,
                adv_id,
                name,
                email,
                mobile,
                role,
                branch_id;
        `;

        const updateResult = await pool.query(updateQuery, [
            branch_id,
            user_id,
        ]);

        return res.status(200).json({
            message: "Branch assigned successfully.",
            data: updateResult.rows[0],
        });

    } catch (err) {

        console.error("Assign Branch To Branch User Error:", err);

        return res.status(500).json({
            message: "Internal server error.",
        });
    }
};

// 🔹 GET ALL BRANCH ROLE USERS
export const getBranchRoleUsers = async (req, res) => {
    try {

        // 🔹 Pagination
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;

        const validatedLimit = Math.min(Math.max(limit, 1), 100);
        const offset = (page - 1) * validatedLimit;

        // 🔹 Search
        const search = req.query.search?.trim() || "";

        // 🔹 Count Query
        const countQuery = `
            SELECT COUNT(*) AS total

            FROM tbl_registeredusers u

            LEFT JOIN tbl_branches b
                ON b.id = u.branch_id

            WHERE u.role = 'BRANCH'
            AND (
                u.name ILIKE $1
                OR u.email ILIKE $1
                OR u.mobile ILIKE $1
                OR u.adv_id ILIKE $1
                OR COALESCE(b.name, '') ILIKE $1
            );
        `;

        const countResult = await pool.query(countQuery, [
            `%${search}%`,
        ]);

        const totalRecords = parseInt(countResult.rows[0].total);

        // 🔹 Main Query
        const query = `
            SELECT
                u.id,
                u.name,
                u.email,
                u.mobile,
                u.city,
                u.state,
                u.role,
                u.date_joined,

                b.id AS branch_id,
                b.name AS branch_name,
                b.city AS branch_city,
                b.state AS branch_state

            FROM tbl_registeredusers u

            LEFT JOIN tbl_branches b
                ON b.id = u.branch_id

            WHERE u.role = 'BRANCH'
            AND (
                u.name ILIKE $1
                OR u.email ILIKE $1
                OR u.mobile ILIKE $1
                OR u.adv_id ILIKE $1
                OR COALESCE(b.name, '') ILIKE $1
            )

            ORDER BY u.updated_at DESC

            LIMIT $2 OFFSET $3;
        `;

        const { rows } = await pool.query(query, [
            `%${search}%`,
            validatedLimit,
            offset,
        ]);

        return res.status(200).json({
            message: "Branch role users fetched successfully.",

            pagination: {
                total_records: totalRecords,
                current_page: page,
                per_page: validatedLimit,
                total_pages: Math.ceil(totalRecords / validatedLimit),
                has_next_page: offset + validatedLimit < totalRecords,
                has_previous_page: page > 1,
            },

            total: rows.length,

            data: rows,
        });

    } catch (err) {

        console.error("Get Branch Role Users Error:", err);

        return res.status(500).json({
            message: "Internal server error.",
        });
    }
};

// 🔹 CHANGE BRANCH OF BRANCH ROLE USER
export const changeBranchForBranchUser = async (req, res) => {
    try {

        const { user_id, branch_id } = req.body;

        // 🔹 Validation
        if (!user_id || !branch_id) {
            return res.status(400).json({
                message: "user_id and branch_id are required.",
            });
        }

        // 🔹 Check User Exists
        const userQuery = `
            SELECT id, role
            FROM tbl_registeredusers
            WHERE id = $1
            LIMIT 1;
        `;

        const userResult = await pool.query(userQuery, [user_id]);

        if (userResult.rows.length === 0) {
            return res.status(404).json({
                message: "User not found.",
            });
        }

        if (userResult.rows[0].role !== "BRANCH") {
            return res.status(400).json({
                message: "User is not a BRANCH role user.",
            });
        }

        // 🔹 Check Branch Exists
        const branchQuery = `
            SELECT id
            FROM tbl_branches
            WHERE id = $1
            LIMIT 1;
        `;

        const branchResult = await pool.query(branchQuery, [branch_id]);

        if (branchResult.rows.length === 0) {
            return res.status(404).json({
                message: "Branch not found.",
            });
        }

        // 🔹 Update Branch
        const updateQuery = `
            UPDATE tbl_registeredusers
            SET
                branch_id = $1,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $2

            RETURNING
                id,
                adv_id,
                name,
                email,
                mobile,
                role,
                branch_id;
        `;

        const updateResult = await pool.query(updateQuery, [
            branch_id,
            user_id,
        ]);

        return res.status(200).json({
            message: "Branch updated successfully.",
            data: updateResult.rows[0],
        });

    } catch (err) {

        console.error("Change Branch For Branch User Error:", err);

        return res.status(500).json({
            message: "Internal server error.",
        });
    }
};