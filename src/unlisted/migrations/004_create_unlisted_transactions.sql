CREATE TABLE IF NOT EXISTS unlisted_transactions (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES unlisted_users(id) ON DELETE CASCADE,
    share_id INT REFERENCES unlisted_shares(id) ON DELETE CASCADE,
    quantity INT NOT NULL,
    type VARCHAR(10) NOT NULL, -- BUY / SELL
    status VARCHAR(20) DEFAULT 'PENDING', -- PENDING / APPROVED / REJECTED
    createdAt TIMESTAMP DEFAULT NOW(),
    updatedAt TIMESTAMP DEFAULT NOW()
);
