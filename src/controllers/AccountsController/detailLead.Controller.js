import pool from "../../config/db.js";
import { Parser } from "json2csv";

//🔹 GET ALL DETAIL LEADS (ADMIN ONLY) WITH PAGINATION
export const getAllDetailLeads = async (req, res) => {
    try {
        // 🔹 Pagination params
        const page = Math.max(parseInt(req.query.page) || 1, 1);
        const limit = Math.min(parseInt(req.query.limit) || 10, 5000);
        const offset = (page - 1) * limit;

        // 🔹 Total count of confirmed leads only
        const countQuery = `
            SELECT COUNT(*) 
            FROM tbl_detail_leads
            WHERE final_lead_confirm_status IS TRUE
        `;

        const countResult = await pool.query(countQuery);
        const totalCount = parseInt(countResult.rows[0].count);

        // 🔹 Fetch confirmed leads with Assigned RM details
        const dataQuery = `
            SELECT 
                dl.*,

                dsa.name AS dsa_name,
                dsa.email AS dsa_email,
                dsa.mobile AS dsa_mobile,

                ru.id AS assigned_rm_user_id,
                ru.name AS assigned_rm_name,
                ru.email AS assigned_rm_email,
                ru.mobile AS assigned_rm_mobile

            FROM tbl_detail_leads dl

            LEFT JOIN tbl_registeredusers ru
                ON dl.assigned_rm_id = ru.id
            
            LEFT JOIN tbl_registeredusers dsa
                ON dl.dsa_id = dsa.id

            WHERE dl.final_lead_confirm_status IS TRUE

            ORDER BY dl.id DESC
            LIMIT $1 OFFSET $2
        `;

        const { rows } = await pool.query(dataQuery, [limit, offset]);

        return res.json({
            success: true,
            page,
            limit,
            total_count: totalCount,
            total_pages: Math.ceil(totalCount / limit),
            count: rows.length,
            detail_leads: rows,
        });

    } catch (error) {

        console.error("Get All Detail Leads Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

//🔹 EDIT DETAIL LEAD PAYOUT FIELDS ONLY
export const updateDetailLead = async (req, res) => {
    try {
        const { id } = req.params;

        if (!id) {
            return res.status(400).json({
                success: false,
                message: "Lead id is required",
            });
        }

        // ✅ Allowed fields only
        const allowedFields = [
            "disbursement_amount",
            "gross_payout_amount",
            "gst_amount",
            "tds_amount",
            "net_payout_amount",
            "payout_date",
            "payout_id",
            "payment_mode",
            "transaction_reference_no",
            "invoice_number",
            "invoice_date",
            "policy_number",
            "agreement_charges",
            "detail_lead_payout_percent",
            "branch_payout",
        ];

        const updates = req.body;

        // ✅ Remove id if passed
        delete updates.id;

        const fields = Object.keys(updates);

        // ✅ Check empty body
        if (fields.length === 0) {
            return res.status(400).json({
                success: false,
                message: "No fields provided to update",
            });
        }

        // ✅ Validate allowed fields only
        const invalidFields = fields.filter(
            (field) => !allowedFields.includes(field)
        );

        if (invalidFields.length > 0) {
            return res.status(400).json({
                success: false,
                message: `Invalid fields: ${invalidFields.join(", ")}`,
            });
        }

        // ✅ Numeric field validation
        const numericFields = [
            "disbursement_amount",
            "gross_payout_amount",
            "gst_amount",
            "tds_amount",
            "net_payout_amount",
            "agreement_charges",
            "detail_lead_payout_percent",
            "branch_payout",
        ];

        for (const field of numericFields) {

            if (
                updates[field] !== undefined &&
                updates[field] !== null &&
                isNaN(Number(updates[field]))
            ) {
                return res.status(400).json({
                    success: false,
                    message: `${field} must be a valid number`,
                });
            }
        }

        // ✅ Build dynamic SET clause
        const setClause = fields
            .map((field, index) => `${field} = $${index + 1}`)
            .join(", ");

        const values = Object.values(updates);

        const query = `
            UPDATE tbl_detail_leads
            SET ${setClause}
            WHERE id = $${fields.length + 1}
            RETURNING *;
        `;

        const { rows } = await pool.query(query, [...values, id]);

        // ✅ Lead not found
        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Lead not found",
            });
        }

        return res.json({
            success: true,
            message: "Lead updated successfully",
            detail_lead: rows[0],
        });

    } catch (error) {

        console.error("Update Detail Lead Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

//🔹 EXPORT ALL DETAIL LEADS (ADMIN ONLY)
export const exportDetailLeads = async (req, res) => {
    try {
        const query = `
      SELECT *
      FROM tbl_detail_leads
      WHERE final_lead_confirm_status = true
      ORDER BY id ASC;
    `;

        const { rows } = await pool.query(query);

        if (!rows.length) {
            return res.status(404).json({
                success: false,
                message: "No data found",
            });
        }

        // Convert JSON to CSV
        const json2csvParser = new Parser();
        const csv = json2csvParser.parse(rows);

        // Set headers for CSV download
        res.header("Content-Type", "text/csv");
        res.attachment("detail_leads.csv");

        return res.send(csv);

    } catch (error) {
        console.error("Export Detail Leads Error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};