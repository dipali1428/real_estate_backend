CREATE TABLE
  tbl_dsa_agreements (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES tbl_registeredusers (id),
    external_uuid TEXT,
    status VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    payment_method VARCHAR(50) CHECK (payment_method IN ('PAY_DIRECTLY', 'USE_COUPON'))
  );

ALTER TABLE tbl_dsa_agreements
ADD COLUMN payment_method VARCHAR(50) CHECK (payment_method IN ('PAY_DIRECTLY', 'USE_COUPON'));