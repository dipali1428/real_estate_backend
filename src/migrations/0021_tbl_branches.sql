CREATE TABLE
    tbl_branches (
        id SERIAL PRIMARY KEY,
        name VARCHAR(150) NOT NULL,
        city VARCHAR(100),
        state VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );