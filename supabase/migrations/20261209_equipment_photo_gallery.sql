-- Applied to production 2026-12-09
ALTER TABLE public.equipment ADD COLUMN IF NOT EXISTS images text[] NOT NULL DEFAULT '{}';

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('equipment', 'equipment', true, 5242880, ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "equipment photos are public" ON storage.objects
  FOR SELECT USING (bucket_id = 'equipment');
CREATE POLICY "admins upload equipment photos" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'equipment' AND public.is_admin());
CREATE POLICY "admins update equipment photos" ON storage.objects
  FOR UPDATE TO authenticated USING (bucket_id = 'equipment' AND public.is_admin());
CREATE POLICY "admins delete equipment photos" ON storage.objects
  FOR DELETE TO authenticated USING (bucket_id = 'equipment' AND public.is_admin());
