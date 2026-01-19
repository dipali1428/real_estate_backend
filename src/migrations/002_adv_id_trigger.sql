-- Add a sequence for incremental number tracking
CREATE SEQUENCE IF NOT EXISTS adv_id_seq START 2619;

-- Add ADV_ID column if not already present
ALTER TABLE tbl_registeredusers ADD COLUMN IF NOT EXISTS adv_id VARCHAR(20) UNIQUE;

-- Create trigger function to auto-generate ADV_ID
CREATE OR REPLACE FUNCTION generate_adv_id()
RETURNS TRIGGER AS $$
DECLARE
    next_num INT;   
BEGIN
    IF NEW.adv_id IS NULL THEN
        next_num := nextval('adv_id_seq');
        NEW.adv_id := 'ADV_' || LPAD(next_num::TEXT, 4, '0');
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to call function before insert
DROP TRIGGER IF EXISTS adv_id_trigger ON tbl_registeredusers;
CREATE TRIGGER adv_id_trigger
BEFORE INSERT ON tbl_registeredusers
FOR EACH ROW
EXECUTE FUNCTION generate_adv_id();

-- Use this query when sequence is mismatched
-- ALTER SEQUENCE adv_id_seq RESTART WITH 2666;
-- ALTER SEQUENCE public.tbl_registeredusers_id_seq RESTART WITH 2622;
