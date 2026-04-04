CREATE TABLE
    IF NOT EXISTS tbl_cibil_requests (
        id SERIAL PRIMARY KEY,
        request_id SERIAL UNIQUE,
        full_name VARCHAR(150) NOT NULL,
        email VARCHAR(100) NOT NULL,
        mobile VARCHAR(15) NOT NULL,
        pan VARCHAR(10) NOT NULL,
        dob DATE NOT NULL,
        cibil_score INT,
        status VARCHAR(50) DEFAULT 'PENDING',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        gender VARCHAR(10) NOT NULL,
        raw_report JSONB
    );

CREATE TABLE
    tbl_cibil_prefill_logs (
        request_id SERIAL PRIMARY KEY,
        full_name VARCHAR(255),
        email VARCHAR(255),
        pan VARCHAR(10),
        mobile VARCHAR(10) NOT NULL,
        status VARCHAR(20),
        raw_response JSONB,
        eligible BOOLEAN DEFAULT NULL,
        failure_reason VARCHAR(255),
        created_at TIMESTAMP DEFAULT NOW ()
    );