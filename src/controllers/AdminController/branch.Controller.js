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