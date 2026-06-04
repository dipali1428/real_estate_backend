CREATE TABLE tbl_education_loans (
    id SERIAL PRIMARY KEY,
    loan_type VARCHAR(255) NOT NULL,
    badge VARCHAR(100),
    is_popular BOOLEAN DEFAULT FALSE,
    max_amount VARCHAR(100),
    interest_rate VARCHAR(100),
    tenure VARCHAR(100),
    features TEXT,
    status VARCHAR(50) DEFAULT 'ACTIVE',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);


