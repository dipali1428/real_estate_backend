CREATE TABLE IF NOT EXISTS tbl_cattle_insurance (
    id SERIAL PRIMARY KEY,
    animal_type VARCHAR(255) UNIQUE NOT NULL,
    badge VARCHAR(100),
    is_popular BOOLEAN DEFAULT false,
    max_cover VARCHAR(255),
    premium VARCHAR(255),
    covered TEXT,
    not_covered TEXT,
    status VARCHAR(50) DEFAULT 'ACTIVE',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
