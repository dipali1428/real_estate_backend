import axios from "axios";

const BASE_URL = process.env.MF_BASE_URL;

// Search mutual funds
export const searchFunds = async (query) => {
  try {
    const response = await axios.get(`${BASE_URL}/mf`);
    const allFunds = response.data;

    const lowerQuery = query.toLowerCase();

    return allFunds
      .filter((f) =>
        f.schemeName.toLowerCase().includes(lowerQuery)
      )
      .slice(0, 20)
      .map((f) => ({
        scheme_code: f.schemeCode,
        scheme_name: f.schemeName,
        fund_house: "",
      }));
  } catch (error) {
    console.error("Error searching funds:", error.message);
    throw error;
  }
};

// Get full fund details
export const getFundDetailsByCode = async (schemeCode) => {
  try {
    const response = await axios.get(`${BASE_URL}/mf/${schemeCode}`);
    return response.data;
  } catch (error) {
    console.error("Error fetching fund details:", error.message);
    throw error;
  }
};
