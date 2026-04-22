CREATE TABLE
    tbl_coupon_batches (
        id SERIAL PRIMARY KEY,
        batch_label VARCHAR(100) NOT NULL,
        prefix VARCHAR(20) NOT NULL,
        total_count INT NOT NULL,
        created_by INT REFERENCES tbl_registeredusers (id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

CREATE TABLE
    tbl_coupons (
        id SERIAL PRIMARY KEY,
        batch_id INT REFERENCES tbl_coupon_batches (id) ON DELETE CASCADE,
        coupon_code VARCHAR(50) UNIQUE NOT NULL,
        status VARCHAR(20) DEFAULT 'UNUSED' CHECK (status IN ('UNUSED', 'USED', 'EXPIRED')),
        used_by INT REFERENCES tbl_registeredusers (id),
        used_at TIMESTAMP,
        agreement_id INT REFERENCES tbl_dsa_agreements (id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        dsa_user_id INT REFERENCES tbl_registeredusers (id),
        dsa_name_snapshot VARCHAR(150)
    );

CREATE TABLE
    tbl_coupon_history (
        id SERIAL PRIMARY KEY,
        coupon_id INT REFERENCES tbl_coupons (id),
        action VARCHAR(50), -- CREATED, USED, EXPIRED
        performed_by INT REFERENCES tbl_registeredusers (id),
        meta JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

CREATE INDEX idx_coupon_status ON tbl_coupons (status);
CREATE INDEX idx_coupon_batch ON tbl_coupons (batch_id);
CREATE INDEX idx_coupon_code ON tbl_coupons (coupon_code);
CREATE INDEX idx_coupon_created_at ON tbl_coupons (created_at);