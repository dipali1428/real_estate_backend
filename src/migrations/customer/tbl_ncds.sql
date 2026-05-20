CREATE TABLE
    IF NOT EXISTS tbl_ncds (
        id SERIAL PRIMARY KEY,
        issuer VARCHAR(255) NOT NULL,
        title VARCHAR(500),
        rating VARCHAR(100),
        rating_agency VARCHAR(100),
        interest VARCHAR(50),
        tenure VARCHAR(100),
        min_invest VARCHAR(100),
        status VARCHAR(20) DEFAULT 'Open',
        payout VARCHAR(100),
        open_date VARCHAR(100),
        close_date VARCHAR(100),
        frequency VARCHAR(100),
        security_type VARCHAR(100),
        face_value VARCHAR(100),
        isin VARCHAR(50) UNIQUE NOT NULL,
        allocation_ratio VARCHAR(100),
        credit_rating_details TEXT,
        highlights TEXT,
        created_at TIMESTAMP DEFAULT NOW ()
    );