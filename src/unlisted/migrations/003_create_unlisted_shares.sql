CREATE TABLE IF NOT EXISTS unlisted_shares (
    id SERIAL PRIMARY KEY,
    company_id INT REFERENCES unlisted_companies(id) ON DELETE CASCADE,
    price NUMERIC(12,2) NOT NULL,
    quantity INT NOT NULL,
    createdat TIMESTAMP DEFAULT NOW(),
    updatedat TIMESTAMP DEFAULT NOW()
);


id,
company_id,
price,
quantity,
createdat,
updatedat,
min_lot_size,
min_investment,
depository
status,
order_type
depository_applicable