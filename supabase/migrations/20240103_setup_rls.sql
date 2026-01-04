-- Enable RLS on profiles and requests
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE equipment ENABLE ROW LEVEL SECURITY;

-- 1. PROFILES POLICIES
-- Everyone can read profiles (to see names in calendar/requests)
DROP POLICY IF EXISTS "Public profiles" ON profiles;
CREATE POLICY "Public profiles" 
ON profiles FOR SELECT 
USING (true);

-- Users can update their own profile
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile" 
ON profiles FOR UPDATE 
USING (auth.uid() = id);

-- Users can insert their own profile (during sign up)
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
CREATE POLICY "Users can insert own profile" 
ON profiles FOR INSERT 
WITH CHECK (auth.uid() = id);

-- 2. EQUIPMENT POLICIES
-- Everyone can read equipment (Catalog is public)
DROP POLICY IF EXISTS "Public equipment" ON equipment;
CREATE POLICY "Public equipment" 
ON equipment FOR SELECT 
USING (true);

-- Only Admins can modify equipment (INSERT, UPDATE, DELETE)
-- Since we don't have a stable is_admin function yet, we'll use a check on the profiles table
-- OR for simplicity/robustness in this migration, we can allow authenticated users to *read*, 
-- but for writing, we really should restrict.
-- Let's try to define is_admin function first.

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'ADMIN'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Admin Equipment Policies
DROP POLICY IF EXISTS "Admins can insert equipment" ON equipment;
CREATE POLICY "Admins can insert equipment" 
ON equipment FOR INSERT 
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update equipment" ON equipment;
CREATE POLICY "Admins can update equipment" 
ON equipment FOR UPDATE 
USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete equipment" ON equipment;
CREATE POLICY "Admins can delete equipment" 
ON equipment FOR DELETE 
USING (public.is_admin());


-- 3. REQUESTS POLICIES (The Core Issue)

-- Users can see their own requests
DROP POLICY IF EXISTS "Users can view own requests" ON requests;
CREATE POLICY "Users can view own requests" 
ON requests FOR SELECT 
USING (auth.uid() = user_id);

-- Users can see APPROVED requests of others (for Calendar availability)
DROP POLICY IF EXISTS "Users can view approved requests" ON requests;
CREATE POLICY "Users can view approved requests" 
ON requests FOR SELECT 
USING (status = 'APPROVED');

-- Admins can see ALL requests
DROP POLICY IF EXISTS "Admins can view all requests" ON requests;
CREATE POLICY "Admins can view all requests" 
ON requests FOR SELECT 
USING (public.is_admin());

-- Users can insert their own requests
DROP POLICY IF EXISTS "Users can insert own requests" ON requests;
CREATE POLICY "Users can insert own requests" 
ON requests FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Users can update their own requests (e.g. while PENDING)
DROP POLICY IF EXISTS "Users can update own requests" ON requests;
CREATE POLICY "Users can update own requests" 
ON requests FOR UPDATE 
USING (auth.uid() = user_id);

-- Admins can update any request (to Approve/Reject)
DROP POLICY IF EXISTS "Admins can update any request" ON requests;
CREATE POLICY "Admins can update any request" 
ON requests FOR UPDATE 
USING (public.is_admin());
