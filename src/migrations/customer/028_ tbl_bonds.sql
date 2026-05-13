CREATE TABLE tbl_bonds (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255),
  category VARCHAR(100),

  yield NUMERIC,
  coupon NUMERIC,
  min_investment NUMERIC,
  maturity VARCHAR(100),

  bond_type VARCHAR(100),
  payout_frequency VARCHAR(50),
  next_call_date DATE,
  rating VARCHAR(10),

  issuer VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE tbl_bonds RENAME COLUMN name TO company;
ALTER TABLE tbl_bonds RENAME COLUMN bond_type TO type;
ALTER TABLE tbl_bonds RENAME COLUMN payout_frequency TO frequency;
ALTER TABLE tbl_bonds ADD COLUMN maturity_date DATE;
ALTER TABLE tbl_bonds ADD COLUMN maturity_text VARCHAR(50);
ALTER TABLE tbl_bonds ADD COLUMN isin VARCHAR(20);
ALTER TABLE tbl_bonds ADD COLUMN featured BOOLEAN DEFAULT FALSE;
ALTER TABLE tbl_bonds RENAME COLUMN yield TO yield_percentage;

-- Perpetual values
UPDATE tbl_bonds
SET maturity_text = maturity
WHERE LOWER(maturity) = 'perpetual';

-- Date values
UPDATE tbl_bonds
SET maturity_date = TO_DATE(maturity, 'DD-Mon-YYYY')
WHERE LOWER(maturity) != 'perpetual'
  AND maturity IS NOT NULL;

SELECT maturity, maturity_date, maturity_text FROM tbl_bonds LIMIT 20;  

ALTER TABLE tbl_bonds DROP COLUMN maturity;
ALTER TABLE tbl_bonds DROP COLUMN issuer;

ALTER TABLE tbl_bonds 
ALTER COLUMN company SET NOT NULL;

ALTER TABLE tbl_bonds
ADD CONSTRAINT tbl_bonds_isin_unique UNIQUE (isin);