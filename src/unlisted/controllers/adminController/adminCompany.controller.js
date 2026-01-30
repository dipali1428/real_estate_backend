import pool from "../../../config/db.js";

/* ===============================
   GET all companies
================================ */
const getAllCompanies = async (req, res) => {
  try {
    const { rows } = await pool.query(
      "SELECT * FROM unlisted_companies ORDER BY id DESC"
    );
    res.status(200).json(rows);
  } catch (err) {
    console.error("GET COMPANIES ERROR:", err);
    res.status(500).json({ message: "Failed to fetch companies" });
  }
};

/* ===============================
   ADD company
================================ */
const addCompany = async (req, res) => {
  try {
    const { name, sector } = req.body;

    if (!name) {
      return res.status(400).json({ message: "Company name is required" });
    }

    await pool.query(
      `INSERT INTO unlisted_companies (name, sector, createdAt, updatedAt)
       VALUES ($1, $2, NOW(), NOW())`,
      [name, sector || null]
    );

    res.status(201).json({ message: "Company added successfully" });
  } catch (err) {
    console.error("ADD COMPANY ERROR:", err);
    res.status(500).json({ message: "Failed to add company" });
  }
};

/* ===============================
   UPDATE company
================================ */
const updateCompany = async (req, res) => {
  try {
    const { id, name, sector } = req.body;

    if (!id || !name) {
      return res.status(400).json({ message: "ID and name are required" });
    }

    const result = await pool.query(
      `UPDATE unlisted_companies
       SET name = $1,
           sector = $2,
           updatedAt = NOW()
       WHERE id = $3`,
      [name, sector || null, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: "Company not found" });
    }

    res.json({ message: "Company updated successfully" });
  } catch (err) {
    console.error("UPDATE COMPANY ERROR:", err);
    res.status(500).json({ message: "Failed to update company" });
  }
};

/* ===============================
   DELETE company
================================ */
const deleteCompany = async (req, res) => {
  try {
    const { id } = req.body;

    if (!id) {
      return res.status(400).json({ message: "Company ID required" });
    }

    const result = await pool.query(
      "DELETE FROM unlisted_companies WHERE id = $1",
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: "Company not found" });
    }

    res.json({ message: "Company deleted successfully" });
  } catch (err) {
    console.error("DELETE COMPANY ERROR:", err);
    res.status(500).json({ message: "Failed to delete company" });
  }
};

export {
  getAllCompanies,
  addCompany,
  updateCompany,
  deleteCompany
};
