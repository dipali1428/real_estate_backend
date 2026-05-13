import db from "../../../../config/db.js";

// ✅ Helper to map DB row to Frontend Bond interface
const mapToFrontend = (row) => ({
    id: row.id,
    company: row.company,
    category: row.category,
    coupon: row.coupon ? `${row.coupon}%` : "0%",
    yield: row.yield_percentage ? `${row.yield_percentage}%` : "0%",
    minInvestment: row.min_investment ? `₹${parseFloat(row.min_investment).toLocaleString('en-IN')}` : "₹0",
    maturity: row.maturity_text || (row.maturity_date ? new Date(row.maturity_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, '-') : "N/A"),
    type: row.type,
    frequency: row.frequency,
    callDate: row.next_call_date ? new Date(row.next_call_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, '-') : null,
    rating: row.rating,
    isin: row.isin,
    featured: row.featured,
    created_at: row.created_at
});

export const getAllBonds = async (req, res) => {
    try {
        const result = await db.query("SELECT * FROM tbl_bonds ORDER BY id DESC");
        const data = result.rows.map(mapToFrontend);
        res.json(data);
    } catch (error) {
        console.error("❌ Error in getAllBonds:", error);
        res.status(500).json({ message: "Error fetching bonds", error: error.message });
    }
};