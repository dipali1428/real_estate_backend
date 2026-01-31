CREATE TABLE tbl_dsa_kyc (
  id SERIAL PRIMARY KEY,

  user_id INT UNIQUE NOT NULL
    REFERENCES tbl_registeredusers(id)
    ON DELETE CASCADE,

  bank_name VARCHAR(150),
  bank_account_number VARCHAR(30),
  ifsc_code VARCHAR(15),
  bank_verified BOOLEAN DEFAULT FALSE,

  aadhaar_number VARCHAR(12),
  aadhaar_verified BOOLEAN DEFAULT FALSE,

  -- 🔹 GST
  gst_number VARCHAR(15),
  gst_verified BOOLEAN DEFAULT FALSE,

  -- 🔹 OVERALL STATUS
  kyc_completed BOOLEAN DEFAULT FALSE,
  
  is_company BOOLEAN DEFAULT FALSE;
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
