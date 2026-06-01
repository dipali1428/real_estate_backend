import pool from "../../../config/db.js";

export const addWishlist = async (req, res) => {
  try {

    const user_id = req.user?.id;

    let { product_type, product_id, product_name } = req.body;

    // Ensure product_id is an integer for database queries
    const pid = parseInt(product_id);
    if (isNaN(pid) && product_type !== 'mutual_fund') {
      console.warn(`[Wishlist] Received non-numeric product_id: ${product_id} for type: ${product_type}`);
    }

    // ================= CHECK EXISTING =================
    const existing = await pool.query(
      `
      SELECT * FROM tbl_wishlist
      WHERE user_id = $1 AND product_type = $2 AND product_id = $3
      `,
      [user_id, product_type, product_id]
    );

    if (existing.rows.length > 0) {

      return res.status(400).json({
        success: false,
        message: "Already added to wishlist",
      });
    }

    let product = null;

    // ================= UNLISTED SHARE =================
    if (product_type === "unlisted_share") {


      const share = await pool.query(
        `SELECT * FROM tbl_shares WHERE id = $1`,
        [product_id]
      );

      product = share.rows[0];
    }

    // ================= MUTUAL FUND =================
    else if (product_type === "mutual_fund") {
      const { nav, risk } = req.body;

      product = {
        product_name: product_name || "Mutual Fund",
        scheme_code: product_id,
        nav: nav || null,
        risk: risk || null,
        is_fallback: true,
      };
    }

    // ================= PMS =================
    else if (product_type === "pms") {
      const { category, returns, min_investments, risk_level } = req.body;

      product = {
        product_name: product_name || "PMS Fund",
        product_id: product_id,
        category: category || null,
        returns: returns || null,
        min_investments: min_investments || null,
        risk_level: risk_level || null, // ✅ FIXED
      };
    }

    // ================= BONDS =================
    // ================= BONDS =================
    else if (product_type === "bonds") {
      const bondResult = await pool.query(
        `
    SELECT 
      id,
      company AS product_name,
      min_investment,
      coupon,
      yield_percentage,
      rating
    FROM tbl_bonds
    WHERE id = $1
    `,
        [product_id]
      );

      const bond = bondResult.rows[0];

      if (bond) {
        product = {
          product_name: bond.product_name,

          // send only required fields
          min_investment: bond.min_investment,
          coupon: bond.coupon,
          yield_percentage: bond.yield_percentage,
          rating: bond.rating,
        };
      }
    }
    // ================= NCD =================
    else if (product_type === "ncd") {
      const ncdResult = await pool.query(
        `
    SELECT 
      id,
      issuer AS product_name,
      title,
      isin,
      interest,
      tenure,
      rating,
      min_invest
    FROM tbl_ncds
    WHERE id = $1
    `,
        [pid]
      );

      const ncd = ncdResult.rows[0];

      if (ncd) {
        product = {
          id: ncd.id,
          product_name: ncd.product_name,
          title: ncd.title,
          isin: ncd.isin,
          interest: ncd.interest,
          tenure: ncd.tenure,
          rating: ncd.rating,
          min_invest: ncd.min_invest,
          // Normalize for frontend
          min_investment: ncd.min_invest,
          yield_percentage: ncd.interest,
        };
      }
    }

    // ================= FD =================
    else if (product_type === "fd") {
      const {
        category, Short_Term, Medium_Term, Long_Term, Mega_Term,
        Special_Offer, best_rate, one_year_rate, senior_citizen_rate, senior_rate
      } = req.body;

      // Try to fetch full details from DB for accuracy
      let dbData = {};
      if (product_id) {
        try {
          const fdRes = await pool.query("SELECT * FROM fd_plans WHERE id = $1", [product_id]);
          if (fdRes.rows.length > 0) dbData = fdRes.rows[0];
        } catch (e) {
          console.error("Error fetching FD plans from DB:", e);
        }
      }

      // Interest Rate: prioritize DB data for accuracy after CSV uploads
      const finalOneYearRate = dbData.one_year_rate || dbData.best_rate || one_year_rate || Short_Term || best_rate || 0;
      const rateNum = parseFloat(String(finalOneYearRate).replace(/[₹%,]/g, ''));

      // Senior Citizen Rate: prioritize DB data, otherwise calculate +0.50
      const finalSeniorRate = dbData.senior_citizen_rate || senior_citizen_rate || senior_rate ||
        (rateNum > 0 ? (rateNum + 0.5).toFixed(2) : 0);

      product = {
        product_name: dbData.company_name || product_name || "FD",
        category: dbData.category || category || "Bank",
        one_year_rate: finalOneYearRate,
        senior_citizen_rate: finalSeniorRate,
        Short_Term: dbData.one_year_rate || Short_Term || null,
        Medium_Term: dbData.two_year_rate || Medium_Term || null,
        Long_Term: dbData.three_year_rate || Long_Term || null,
        Mega_Term: dbData.five_year_rate || Mega_Term || null,
        Special_Offer: dbData.special_offer || Special_Offer || null,
        best_rate: dbData.best_rate || best_rate || finalOneYearRate,
        is_fallback: !dbData.id
      };
    }
    // ================= REAL ESTATE =================
    else if (product_type === "real-estate") {
      const {
        yield_percentage,
        location,
        total_area,
        rera_id,
        total_asset_value,
        developer_name,
        min_investment,
        price,
        logo_url,
        status,
      } = req.body;

      const realEstateResult = await pool.query(
        `
        SELECT 
          id,
          project_name,
          developer_name,
          location,
          yield_percentage,
          min_investment,
          total_area,
          rera_id,
          total_asset_value,
          status,
          project_type,
          current_status,
          image_url
        FROM tbl_real_estate_investments 
        WHERE id = $1
        `,
        [product_id]
      );
      const dbProperty = realEstateResult.rows[0];

      if (dbProperty) {


        product = {
          id: dbProperty.id,
          product_name: dbProperty.project_name,
          developer_name: dbProperty.developer_name,
          location: dbProperty.location,
          yield_percentage: dbProperty.yield_percentage,
          min_investment: dbProperty.min_investment,
          total_area: dbProperty.total_area,
          rera_id: dbProperty.rera_id,
          total_asset_value: dbProperty.total_asset_value,
          status: dbProperty.status,
          project_type: dbProperty.project_type,
          current_status: dbProperty.current_status,
          price: dbProperty.min_investment || price || 0,
          image_url: dbProperty.image_url || null,
          logo_url: dbProperty.image_url || logo_url || "",
          is_fallback: false,
        };
      } else {

        product = {
          product_name: product_name || "Real Estate Property",
          id: product_id,
          developer_name: developer_name || null,
          location: location || null,
          yield_percentage: yield_percentage || null,
          min_investment: min_investment || 0,
          total_area: total_area || null,
          rera_id: rera_id || null,
          total_asset_value: total_asset_value || 0,
          price: price || min_investment || 0,
          logo_url: logo_url || "",
          is_fallback: true,
        };
      }
    }
    else if (product_type === "pms") {
      const fundResult = await pool.query("SELECT * FROM tbl_pms_funds WHERE id = $1", [product_id]);
      if (fundResult.rows.length > 0) {
        product = fundResult.rows[0];
      } else {
        // Fallback for manual adds
        const pData = req.body.product_data || {};
        product = {
          product_name: product_name || "PMS Fund",
          product_id: product_id,
          category: req.body.category || pData.category || null,
          returns: req.body.returns || pData.returns || null,
          min_investment: req.body.min_investment || pData.min_investment || pData.minInvestment || null,
          risk_level: req.body.risk_level || pData.risk_level || pData.risk || null,
          color: pData.color || null,
          is_fallback: true,
        };
      }
    } else if (product_type === "aif") {
      try {
        const fundResult = await pool.query(
          "SELECT * FROM aif_funds WHERE id = $1",
          [product_id]
        );

        if (fundResult.rows.length > 0) {
          product = fundResult.rows[0];
        } else {
          const pData = req.body.product_data || {};

          product = {
            product_name: product_name || "AIF Fund",
            product_id: product_id,
            category: req.body.category || pData.category || null,
            returns: req.body.returns || pData.returns || null,
            min_investment:
              req.body.min_investment ||
              pData.min_investment ||
              pData.minInvestment ||
              null,
            risk_level:
              req.body.risk_level ||
              pData.risk_level ||
              pData.risk ||
              null,
            color: pData.color || null,
            is_fallback: true,
          };
        }
      } catch (error) {
        console.error("AIF wishlist error:", error.message);
      }
    }
    // ================= PRODUCT NOT FOUND =================
    if (!product) {


      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }



    // ================= INSERT =================
    const result = await pool.query(
      `
      INSERT INTO tbl_wishlist(
        user_id,
        product_type,
        product_id,
        product_name,
        product_data
      )
      VALUES ($1,$2,$3,$4,$5)
      RETURNING *
      `,
      [
        user_id,
        product_type,
        pid,
        product.shares_name || product.product_name || product.fund_name || product_name,
        JSON.stringify(product),
      ]
    );


    res.status(200).json({
      success: true,
      message: "Added to wishlist successfully",
      data: result.rows[0],
    });
 } catch (error) {
  console.error("Add Wishlist Error:", error.message);

  res.status(500).json({
    success: false,
    message: "Failed to add wishlist",
  });
}
};