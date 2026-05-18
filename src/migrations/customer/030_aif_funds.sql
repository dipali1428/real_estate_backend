-- Create AIF Funds Table
CREATE TABLE IF NOT EXISTS aif_funds (
    id SERIAL PRIMARY KEY,
    fund_name TEXT UNIQUE NOT NULL,
    category TEXT,
    structure TEXT,
    manager TEXT,
    strategy TEXT,
    sector_allocation TEXT,
    stage_allocation TEXT,
    min_investment TEXT,
    tenure TEXT,
    target_irr TEXT,
    management_fee TEXT,
    performance_fee TEXT,
    hurdle_rate TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index for faster searching
CREATE INDEX IF NOT EXISTS idx_aif_fund_name ON aif_funds(fund_name);
