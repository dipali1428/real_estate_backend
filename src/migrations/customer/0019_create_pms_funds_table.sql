-- Create PMS Funds Table
CREATE TABLE
    IF NOT EXISTS tbl_pms_funds (
        id SERIAL PRIMARY KEY,
        fund_name TEXT UNIQUE NOT NULL,
        description TEXT,
        category TEXT,
        risk_level TEXT,
        min_investment NUMERIC,
        aum NUMERIC,
        return_1y NUMERIC,
        return_3y NUMERIC,
        benchmark TEXT,
        inception_date DATE,
        portfolio_style TEXT,
        strategy_type TEXT,
        sector_exposure JSONB DEFAULT '{}',
        market_allocation JSONB DEFAULT '{}',
        top_holdings TEXT,
        notes TEXT,
        created_at TIMESTAMP DEFAULT NOW (),
        updated_at TIMESTAMP DEFAULT NOW (),
        return_5y DECIMAL
    );

-- Index for faster searching
CREATE INDEX IF NOT EXISTS idx_pms_fund_name ON tbl_pms_funds (fund_name);

ALTER TABLE tbl_pms_funds ADD CONSTRAINT unique_fund_name UNIQUE (fund_name);

-- Create PMS Meetings Table
CREATE TABLE
    IF NOT EXISTS tbl_pms_meetings (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES tbl_registeredusers (id),
        pms_fund_id TEXT,
        pms_fund_name TEXT,
        meeting_time TIMESTAMP NOT NULL,
        whatsapp_number TEXT,
        notify_whatsapp BOOLEAN DEFAULT TRUE,
        notify_email BOOLEAN DEFAULT TRUE,
        meet_link TEXT,
        status TEXT DEFAULT 'Scheduled',
        created_at TIMESTAMP DEFAULT NOW ()
    );

-- Index for user filter
CREATE INDEX IF NOT EXISTS idx_pms_meetings_user_id ON pms_meetings (user_id);