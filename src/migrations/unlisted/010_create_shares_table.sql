CREATE TABLE shares (
    id SERIAL PRIMARY KEY,
    shares_name VARCHAR(255) NOT NULL UNIQUE,      
    logo_url VARCHAR(500),                         
    price NUMERIC(18,2) NOT NULL,                 
    depository_applicable VARCHAR(50),           
    min_lot_size INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
ALTER TABLE shares
ALTER COLUMN shares_name TYPE CITEXT;

ALTER TABLE shares
ADD CONSTRAINT unique_share_name UNIQUE (shares_name);

ALTER TABLE shares
ADD COLUMN is_active BOOLEAN DEFAULT true;