-- Add Maintenance fields to equipment table
ALTER TABLE equipment 
ADD COLUMN IF NOT EXISTS last_maintenance_date TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS maintenance_history JSONB DEFAULT '[]'::jsonb;

-- Add Waybill data to requests table
ALTER TABLE requests
ADD COLUMN IF NOT EXISTS waybill_data JSONB;

-- Grant access to these new columns (if needed, usually auto-inherited by table policies, but good to be sure)
-- Policies already cover "UPDATE" on the table, so if the column exists, it should work.
