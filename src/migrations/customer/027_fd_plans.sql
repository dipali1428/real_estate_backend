CREATE TABLE fd_plans (
    id SERIAL PRIMARY KEY,

    company_name TEXT UNIQUE NOT NULL,
    category TEXT NOT NULL,

    one_year_rate NUMERIC,
    two_year_rate NUMERIC,
    three_year_rate NUMERIC,
    five_year_rate NUMERIC,

    best_rate NUMERIC,
    senior_citizen_rate NUMERIC,

    special_offer TEXT,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);