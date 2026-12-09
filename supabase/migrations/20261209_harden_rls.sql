-- Harden row-level security (NOT applied automatically: run in Supabase SQL editor after review).
--
-- Problems with the current policies:
-- 1. "Users can update own profile" lets any partner set profiles.role = 'ADMIN' on their own row
--    through the public API, and is_admin() then gives them full admin rights.
-- 2. "Users can update own requests" lets a partner change the status of their own request
--    (e.g. approve it themselves) or move it to another user/equipment.
--
-- Fix: block these column changes for non-admins with BEFORE UPDATE triggers.
-- The app itself never does these updates as a partner, so nothing in the UI changes.

CREATE OR REPLACE FUNCTION public.prevent_self_role_change()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only admins can change roles';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS profiles_role_guard ON profiles;
CREATE TRIGGER profiles_role_guard
BEFORE UPDATE ON profiles
FOR EACH ROW EXECUTE FUNCTION public.prevent_self_role_change();

-- New profiles created by a user themselves are always partners.
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
CREATE POLICY "Users can insert own profile"
ON profiles FOR INSERT
WITH CHECK (auth.uid() = id AND (role IS NULL OR role = 'PARTNER' OR public.is_admin()));

CREATE OR REPLACE FUNCTION public.guard_request_update()
RETURNS TRIGGER AS $$
BEGIN
  IF public.is_admin() THEN
    RETURN NEW;
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status
     OR NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.equipment_id IS DISTINCT FROM OLD.equipment_id
     OR NEW.waybill_data IS DISTINCT FROM OLD.waybill_data THEN
    RAISE EXCEPTION 'Only admins can change status, owner, equipment or waybill of a request';
  END IF;
  -- Partners may only edit dates/price of requests that are still pending.
  IF OLD.status <> 'PENDING' THEN
    RAISE EXCEPTION 'Only pending requests can be edited';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS requests_update_guard ON requests;
CREATE TRIGGER requests_update_guard
BEFORE UPDATE ON requests
FOR EACH ROW EXECUTE FUNCTION public.guard_request_update();

-- New requests from partners always start as PENDING.
DROP POLICY IF EXISTS "Users can insert own requests" ON requests;
CREATE POLICY "Users can insert own requests"
ON requests FOR INSERT
WITH CHECK (auth.uid() = user_id AND (status = 'PENDING' OR public.is_admin()));
