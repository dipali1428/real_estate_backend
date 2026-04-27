CREATE TABLE
  tbl_dsa_agreements (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES tbl_registeredusers (id),
    external_uuid TEXT,
    status VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    payment_method VARCHAR(50) CHECK (payment_method IN ('PAY_DIRECTLY', 'USE_COUPON'))
  );


CREATE TABLE
  tbl_dsa_payments (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES tbl_registeredusers (id),
    agreement_id INT NULL REFERENCES tbl_dsa_agreements (id),
    cf_order_id VARCHAR(100) UNIQUE,
    cf_payment_id VARCHAR(100) UNIQUE,
    cf_signature VARCHAR(255),
    cf_order_token TEXT,
    payment_gateway VARCHAR(50) DEFAULT 'CASHFREE',
    amount NUMERIC(10, 2) NOT NULL,
    currency VARCHAR(10) DEFAULT 'INR',
    status VARCHAR(50) DEFAULT 'CREATED', -- CREATED, PAID, FAILED
    attempts INT DEFAULT 0,
    metadata JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    paid_at TIMESTAMP
  );

CREATE INDEX idx_payment_user_status ON tbl_dsa_payments (user_id, status);