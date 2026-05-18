-- Create AIF Meetings Table
CREATE TABLE IF NOT EXISTS aif_meetings (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES tbl_registeredusers(id),
    aif_fund_id TEXT,
    aif_fund_name TEXT,
    meeting_time TIMESTAMP NOT NULL,
    whatsapp_number TEXT,
    notify_whatsapp BOOLEAN DEFAULT TRUE,
    notify_email BOOLEAN DEFAULT TRUE,
    meet_link TEXT,
    status TEXT DEFAULT 'Scheduled',
    created_at TIMESTAMP DEFAULT NOW()
);

-- Index for user filter
CREATE INDEX IF NOT EXISTS idx_aif_meetings_user_id ON aif_meetings(user_id);