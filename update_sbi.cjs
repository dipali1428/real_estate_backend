const { Pool } = require('pg');
require('dotenv').config({ path: 'c:/Users/pc/Desktop/WorkSpace/dashboard-backend/.env' });
const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT
});
const highlights = '10X rewards on Dominos, Myntra, Yatra & more.|Low annual fee & easy approval.|5X rewards on online shopping.';
const detailedFeatures = '10X Reward Points equivalent to 2.5% value back on Amazon, BookMyShow, Cleartrip, and Lenskart.|Earn 5X Reward Points (1.25% value back) on all other online purchases.|Milestone Rewards: E-vouchers worth ₹2,000 each on hitting ₹1 Lakh and ₹2 Lakhs annual spends.|Points can be redeemed for a wide range of gifts or used to pay outstanding credit card balance.|Contactless Advantage: Just tap and pay for daily purchases up to ₹5000 securely.';
pool.query('UPDATE tbl_credit_cards SET highlights = $1, detailed_features = $2, tags = $3, joining_fee = $4, annual_fee = $5 WHERE card_name = $6', [highlights, detailedFeatures, 'Rewards|Online Shopping', '₹499 + taxes', '₹499 + taxes', 'SimplyCLICK SBI Card'])
  .then(res => console.log('Updated ' + res.rowCount))
  .catch(console.error)
  .finally(() => pool.end());
