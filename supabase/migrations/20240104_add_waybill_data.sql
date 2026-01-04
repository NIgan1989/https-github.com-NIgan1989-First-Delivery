-- Migration to add waybill_data column to requests table
-- Run this in your Supabase SQL Editor

ALTER TABLE public.requests 
ADD COLUMN IF NOT EXISTS waybill_data JSONB;

-- Comment on column
COMMENT ON COLUMN public.requests.waybill_data IS 'Stores waybill details like driver, fuel, speedometer as JSON';
