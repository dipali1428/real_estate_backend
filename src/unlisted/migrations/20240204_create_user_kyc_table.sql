-- Create user_kyc table
CREATE TABLE IF NOT EXISTS user_kyc (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,

    pan_number VARCHAR(20),
    pan_document TEXT,

    id_proof_type VARCHAR(20),
    id_proof_number VARCHAR(50),
    id_proof_document TEXT,

    address_proof_document TEXT,
    bank_document TEXT,

    status VARCHAR(20) DEFAULT 'PENDING',
    rejection_reason TEXT,

    updated_by INT,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index for faster lookups
CREATE INDEX IF NOT EXISTS idx_user_kyc_user_id
ON user_kyc(user_id);

-- Status constraint
ALTER TABLE user_kyc
ADD CONSTRAINT IF NOT EXISTS chk_user_kyc_status
CHECK (status IN ('PENDING', 'SUBMITTED', 'APPROVED', 'REJECTED'));
