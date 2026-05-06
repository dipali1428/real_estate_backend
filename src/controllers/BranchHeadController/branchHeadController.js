import pool from "../../config/db.js";

export const getBranchHeadDashboard = async (req, res) => {
    try {
        const userId = req.user.id;

        // 1️⃣ Get Branch Head details
        const userResult = await pool.query(
            `SELECT id, role, branch_id 
       FROM tbl_registeredusers 
       WHERE id = $1`,
            [userId]
        );

        const user = userResult.rows[0];

        if (!user || user.role !== "BRANCHHEAD") {
            return res.status(403).json({ message: "Access denied" });
        }

        const branchId = user.branch_id;

        if (!branchId) {
            return res.status(400).json({ message: "Branch not assigned" });
        }

        // 2️⃣ Get Branch Details
        const branchResult = await pool.query(
            `SELECT * FROM tbl_branches WHERE id = $1`,
            [branchId]
        );

        const branchDetails = branchResult.rows[0];

        // 3️⃣ Get All DSAs in this Branch
        const dsaResult = await pool.query(
            `SELECT id, name, email, mobile, date_joined 
       FROM tbl_registeredusers 
       WHERE branch_id = $1 AND role = 'DSA'`,
            [branchId]
        );

        const dsas = dsaResult.rows;

        // 4️⃣ Get Detail Leads (with DSA name)
        const detailLeadsResult = await pool.query(
            `SELECT 
          l.id,
          l.lead_name,
          l.contact_number,
          l.product_type,
          l.status,
          l.created_at,
          l.dsa_id,
          u.name AS dsa_name
       FROM tbl_detail_leads l
       JOIN tbl_registeredusers u ON u.id = l.dsa_id
       WHERE l.branch_id = $1
       ORDER BY l.created_at DESC`,
            [branchId]
        );

        const detailLeads = detailLeadsResult.rows;

        // 5️⃣ Get Referral Leads (with DSA name)
        const referralLeadsResult = await pool.query(
            `SELECT 
          r.id,
          r.ref_id,
          r.lead_name,
          r.contact_number,
          r.email,
          r.department,
          r.sub_category,
          r.status,
          r.referral_lead_status,
          r.created_at,
          r.dsa_id,
          u.name AS dsa_name
       FROM tbl_referral_leads r
       JOIN tbl_registeredusers u ON u.id = r.dsa_id
       WHERE r.branch_id = $1
       ORDER BY r.created_at DESC`,
            [branchId]
        );

        const referralLeads = referralLeadsResult.rows;

        // 6️⃣ Summary Counts
        const totalDsas = dsas.length;
        const totalDetailLeads = detailLeads.length;
        const totalReferralLeads = referralLeads.length;
        const totalLeads = totalDetailLeads + totalReferralLeads;

        // 7️⃣ Analytics - Detail Leads per DSA
        const leadsPerDsaResult = await pool.query(
            `SELECT dsa_id, COUNT(*) as total_leads
       FROM tbl_detail_leads
       WHERE branch_id = $1
       GROUP BY dsa_id`,
            [branchId]
        );

        // 8️⃣ Detail Leads Status
        const detailStatusResult = await pool.query(
            `SELECT status, COUNT(*) as count
       FROM tbl_detail_leads
       WHERE branch_id = $1
       GROUP BY status`,
            [branchId]
        );

        // 9️⃣ Referral Leads Status
        const referralStatusResult = await pool.query(
            `SELECT referral_lead_status as status, COUNT(*) as count
       FROM tbl_referral_leads
       WHERE branch_id = $1
       GROUP BY referral_lead_status`,
            [branchId]
        );

        // 🔟 FINAL RESPONSE
        res.json({
            branch: branchDetails,

            summary: {
                total_dsas: totalDsas,
                total_leads: totalLeads,
                total_detail_leads: totalDetailLeads,
                total_referral_leads: totalReferralLeads,
            },

            dsas,

            leads: {
                detail_leads: detailLeads,
                referral_leads: referralLeads,
            },

            analytics: {
                detail_leads: {
                    leads_per_dsa: leadsPerDsaResult.rows,
                    status_breakdown: detailStatusResult.rows,
                },
                referral_leads: {
                    status_breakdown: referralStatusResult.rows,
                },
            },
        });

    } catch (err) {
        console.error("Branch Dashboard Error:", err);
        res.status(500).json({ message: "Server error" });
    }
};