import fs from "fs";
import csv from "csv-parser";
import pool from "../../config/db.js";

export const uploadCSVToDB = async (req, res) => {
  const userRole = req.user?.role;

  if (!userRole || userRole !== "ADMIN") {
    return res.status(403).json({ success: false, message: "Access denied." });
  }

  if (!req.file) {
    return res
      .status(400)
      .json({ success: false, message: "CSV file is required." });
  }

  const filePath = req.file.path;
  const records = [];

  let client;
  try {
    await new Promise((resolve, reject) => {
      fs.createReadStream(filePath)
        .pipe(csv())
        .on("data", (row) => records.push(row))
        .on("end", resolve)
        .on("error", reject);
    });

    if (records.length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "CSV file is empty." });
    }

    client = await pool.connect();
    await client.query("BEGIN");

    // ✅ 0) IMPORTANT: Clear dependent tables first (because they FK to tbl_registeredusers)
    // Adjust order if you have more tables referencing tbl_registeredusers(id)
    await client.query(
      "TRUNCATE TABLE tbl_support_tickets RESTART IDENTITY CASCADE"
    );
    await client.query(
      "TRUNCATE TABLE tbl_referral_leads RESTART IDENTITY CASCADE"
    );

    // ✅ 1) Clear users table (CASCADE also clears other dependent tables if any)
    await client.query(
      "TRUNCATE TABLE tbl_registeredusers RESTART IDENTITY CASCADE"
    );

    // ✅ 2) Insert users WITHOUT referred_by_rm first (avoid self-FK ordering issue)
    const insertQuery = `
      INSERT INTO tbl_registeredusers (
        id,
        adv_id,
        name,
        email,
        mobile,
        pan,
        city,
        head,
        category,
        password,
        date_joined,
        updated_at,
        role,
        department,
        sub_category,
        referral_code,
        pan_verified,
        state
      )
      VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18
      )
    `;

    for (const row of records) {
      const values = [
        row.id && row.id !== "null" ? Number(row.id) : null,
        row.adv_id,
        row.name,
        row.email,
        row.mobile,
        row.pan,
        row.city,
        row.head,
        row.category,
        row.password,
        row.date_joined && row.date_joined !== "null" ? row.date_joined : null,
        row.updated_at && row.updated_at !== "null" ? row.updated_at : null,
        row.role,
        row.department,
        row.sub_category,
        row.referral_code && row.referral_code !== "null"
          ? row.referral_code
          : null,
        row.pan_verified,
        row.state,
      ];

      await client.query(insertQuery, values);
    }

    // ✅ 3) Second pass: set referred_by_rm only after all ids exist
    const updateRefQuery = `
      UPDATE tbl_registeredusers
      SET referred_by_rm = $1
      WHERE id = $2
    `;

    for (const row of records) {
      const ref =
        row.referred_by_rm && row.referred_by_rm !== "null"
          ? Number(row.referred_by_rm)
          : null;
      const id = row.id && row.id !== "null" ? Number(row.id) : null;

      if (ref !== null && id !== null) {
        await client.query(updateRefQuery, [ref, id]);
      }
    }

    // ✅ 4) Reset sequence to max(id)
    await client.query(`
      SELECT setval(
        pg_get_serial_sequence('tbl_registeredusers', 'id'),
        COALESCE((SELECT MAX(id) FROM tbl_registeredusers), 1)
      );
    `);

    await client.query("COMMIT");

    return res.status(200).json({
      success: true,
      message: "CSV loaded into local DB successfully (table replaced).",
      insertedCount: records.length,
    });
  } catch (error) {
    if (client) await client.query("ROLLBACK");
    console.error("CSV Upload Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  } finally {
    if (client) client.release();
    fs.unlinkSync(filePath);
  }
};
