CREATE TABLE tbl_corporate_actions (
    id SERIAL PRIMARY KEY,

    share_id INTEGER REFERENCES shares(id) ON DELETE CASCADE,

    title TEXT NOT NULL,
    description TEXT,

    type VARCHAR(50) NOT NULL CHECK (
        type IN ('ARTICLE', 'PRESS', 'REPORT', 'BONUS', 'SPLIT', 'DIVIDEND')
    ),

    source VARCHAR(255),          -- e.g. NewsAPI, Moneycontrol
    source_url TEXT,              -- original article link

    action_date DATE,             -- for real corporate actions
    record_date DATE,             -- optional (for dividend/bonus)

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE tbl_corporate_actions
ADD CONSTRAINT unique_title UNIQUE (title);

CREATE INDEX idx_corporate_share ON tbl_corporate_actions(share_id);

CREATE INDEX idx_corporate_type ON tbl_corporate_actions(type);

CREATE INDEX idx_corporate_created_at ON tbl_corporate_actions(created_at DESC);
