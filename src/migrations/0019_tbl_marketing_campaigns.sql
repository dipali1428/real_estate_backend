CREATE TABLE
    tbl_marketing_campaigns (
        id SERIAL PRIMARY KEY,
        template_name TEXT NOT NULL,
        category TEXT NOT NULL,
        sub_category TEXT NOT NULL,
        description TEXT,
        image_url TEXT NOT NULL,
        image_key TEXT NOT NULL,
        uploaded_by INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

CREATE TABLE
    tbl_payout_grid_structures (
        id SERIAL PRIMARY KEY,
        payout_grid_name TEXT NOT NULL,
        main_category TEXT NOT NULL,
        sub_category TEXT NOT NULL,
        file_url TEXT NOT NULL,
        file_key TEXT NOT NULL,
        uploaded_by INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );