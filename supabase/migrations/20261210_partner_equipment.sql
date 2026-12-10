-- «Техника партнёров»: equipment taken on sublease from partner companies (type = 'PARTNER').
-- Partner name is public (shown in the catalog); contract number and end date are admin-only,
-- so they live in a separate table instead of on the publicly readable equipment row.
ALTER TABLE public.equipment ADD COLUMN IF NOT EXISTS partner_name text;

CREATE TABLE IF NOT EXISTS public.equipment_partner_contracts (
  equipment_id text PRIMARY KEY REFERENCES public.equipment(id) ON DELETE CASCADE,
  contract_number text,
  valid_until date,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.equipment_partner_contracts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admins manage partner contracts" ON public.equipment_partner_contracts
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
