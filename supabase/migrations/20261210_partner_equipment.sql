-- «Техника партнёров»: equipment taken on sublease from partner companies (type = 'PARTNER').
-- Additive and nullable: existing rows and older app builds are unaffected.
ALTER TABLE public.equipment ADD COLUMN IF NOT EXISTS partner_name text;
ALTER TABLE public.equipment ADD COLUMN IF NOT EXISTS partner_contract text;
ALTER TABLE public.equipment ADD COLUMN IF NOT EXISTS partner_contract_until date;
