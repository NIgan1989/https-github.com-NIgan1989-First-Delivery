-- Where the rented machine will work (city, site, address). Filled by the booking form.
ALTER TABLE public.requests ADD COLUMN IF NOT EXISTS work_site text;
