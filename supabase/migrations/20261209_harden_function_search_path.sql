-- Supabase security advisor fixes (applied to prod 2026-12-09)
ALTER FUNCTION public.is_admin() SET search_path = public, pg_temp;
ALTER FUNCTION public.handle_new_user() SET search_path = public, pg_temp;
-- handle_new_user is only a trigger on auth.users; nobody should call it via /rpc
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
