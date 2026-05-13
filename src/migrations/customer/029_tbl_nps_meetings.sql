CREATE TABLE IF NOT EXISTS tbl_nps_meetings (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    meeting_date DATE NOT NULL,
    meeting_time TEXT NOT NULL,
    topic TEXT NOT NULL,
    note TEXT,
    whatsapp_number TEXT,
    notify_whatsapp BOOLEAN DEFAULT TRUE,
    notify_email BOOLEAN DEFAULT TRUE,
    meeting_link TEXT,
    meeting_type TEXT,
    status TEXT DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index for faster lookups
CREATE INDEX IF NOT EXISTS idx_tbl_nps_meetings_user_id ON tbl_nps_meetings(user_id);
CREATE INDEX IF NOT EXISTS idx_tbl_nps_meetings_status ON tbl_nps_meetings(status);
