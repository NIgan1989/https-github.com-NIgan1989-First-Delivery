-- Add localization and location columns to equipment table
ALTER TABLE equipment ADD COLUMN IF NOT EXISTS name_kz TEXT;
ALTER TABLE equipment ADD COLUMN IF NOT EXISTS name_en TEXT;
ALTER TABLE equipment ADD COLUMN IF NOT EXISTS description_kz TEXT;
ALTER TABLE equipment ADD COLUMN IF NOT EXISTS description_en TEXT;

ALTER TABLE equipment ADD COLUMN IF NOT EXISTS city TEXT DEFAULT 'Алматы';
ALTER TABLE equipment ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION;
ALTER TABLE equipment ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;

-- Add index for city filtering
CREATE INDEX IF NOT EXISTS idx_equipment_city ON equipment(city);
