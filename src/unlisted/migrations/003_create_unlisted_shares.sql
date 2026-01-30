CREATE TABLE IF NOT EXISTS unlisted_shares (
    id SERIAL PRIMARY KEY,
    company_id INT REFERENCES unlisted_companies(id) ON DELETE CASCADE,
    price NUMERIC(12,2) NOT NULL,
    quantity INT NOT NULL,
    createdAt TIMESTAMP DEFAULT NOW(),
    updatedAt TIMESTAMP DEFAULT NOW()
);
