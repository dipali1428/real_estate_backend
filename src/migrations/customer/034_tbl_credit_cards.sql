CREATE TABLE IF NOT EXISTS tbl_credit_cards (
    id SERIAL PRIMARY KEY,
    card_name VARCHAR(255) NOT NULL,
    bank_name VARCHAR(255),
    card_type VARCHAR(100),
    annual_fee VARCHAR(255),
    status VARCHAR(50) DEFAULT 'ACTIVE',
    image_url TEXT,
    joining_fee VARCHAR(255),
    category VARCHAR(255),
    best_for VARCHAR(255),
    tags TEXT,
    highlights TEXT,
    detailed_features TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(card_name, bank_name)
);


   SELECT * FROM public.tbl_credit_cards
   ORDER BY id ASC 