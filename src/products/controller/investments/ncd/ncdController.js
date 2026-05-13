import db from "../../../../config/db.js";

// Helper to map DB row to Frontend NCD interface
const mapToFrontend = (row) => {
    let highlights = [];
    try {
        if (row.highlights) {
            if (row.highlights.startsWith('[')) {
                highlights = JSON.parse(row.highlights);
            } else {
                highlights = row.highlights.split(',').map(h => h.trim());
            }
        }
    } catch (e) {
        highlights = [row.highlights];
    }

    return {
        id: row.id,
        issuer: row.issuer,
        title: row.title,
        rating: row.rating,
        ratingAgency: row.rating_agency,
        interest: row.interest,
        tenure: row.tenure,
        minInvest: row.min_invest,
        status: row.status,
        payout: row.payout,
        openDate: row.open_date,
        closeDate: row.close_date,
        frequency: row.frequency,
        securityType: row.security_type,
        faceValue: row.face_value,
        isin: row.isin,
        allocationRatio: row.allocation_ratio,
        creditRatingDetails: row.credit_rating_details,
        highlights: highlights
    };
};

export const getAllNCDs = async (req, res) => {
    try {
        const result = await db.query("SELECT * FROM tbl_ncds ORDER BY id DESC");
        const data = result.rows.map(mapToFrontend);
        res.json(data);
    } catch (error) {
        console.error("❌ Error in getAllNCDs:", error);
        res.status(500).json({ message: "Error fetching NCDs", error: error.message });
    }
};
