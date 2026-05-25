-- Create Mortgage Loan Plans Table
CREATE TABLE IF NOT EXISTS tbl_mortgage_loan_plans (
    id SERIAL PRIMARY KEY,
    bank_name TEXT NOT NULL,
    category TEXT NOT NULL,
    interest_rate TEXT NOT NULL,
    processing_fee TEXT,
    benefits JSONB DEFAULT '[]',
    color TEXT DEFAULT 'blue',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(bank_name, category)
);

-- Index for searching
CREATE INDEX IF NOT EXISTS idx_mortgage_loan_bank_name ON tbl_mortgage_loan_plans (bank_name);
CREATE INDEX IF NOT EXISTS idx_mortgage_loan_category ON tbl_mortgage_loan_plans (category);

-- Trigger to update updated_at
CREATE OR REPLACE FUNCTION update_mortgage_loan_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER trg_update_mortgage_loan_updated_at
BEFORE UPDATE ON tbl_mortgage_loan_plans
FOR EACH ROW
EXECUTE FUNCTION update_mortgage_loan_updated_at();
