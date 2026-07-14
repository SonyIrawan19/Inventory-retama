-- 1. Add last_login column to user_profiles
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS last_login TIMESTAMPTZ;

-- 2. Fix approvals RLS: employees should be able to READ all approvals (to see status of their requests)
-- Drop the restrictive employee_read_own_approvals policy
DROP POLICY IF EXISTS employee_read_own_approvals ON approvals;

-- Create a new policy that allows all authenticated users to read approvals
CREATE POLICY "authenticated_read_approvals" ON approvals
  FOR SELECT TO authenticated USING (true);

-- 3. Fix stock_out RLS: employees should be able to read all stock_out records
DROP POLICY IF EXISTS employee_read_own_stock_out ON stock_out;
CREATE POLICY "authenticated_read_stock_out" ON stock_out
  FOR SELECT TO authenticated USING (true);

-- 4. Fix audit_logs: allow all authenticated users to read (for transparency)
DROP POLICY IF EXISTS admin_read_audit_logs ON audit_logs;
CREATE POLICY "authenticated_read_audit_logs" ON audit_logs
  FOR SELECT TO authenticated USING (true);

-- 5. Fix user_profiles: allow all authenticated users to read profiles (needed for showing names in audit trail, approvals, etc.)
DROP POLICY IF EXISTS admin_read_profiles ON user_profiles;
DROP POLICY IF EXISTS user_read_own_profile ON user_profiles;
CREATE POLICY "authenticated_read_profiles" ON user_profiles
  FOR SELECT TO authenticated USING (true);

-- 6. Ensure notifications are readable by all authenticated users
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy WHERE polrelid = 'notifications'::regclass AND polname = 'authenticated_read_notifications'
  ) THEN
    CREATE POLICY "authenticated_read_notifications" ON notifications
      FOR SELECT TO authenticated USING (auth.uid() = user_id);
  END IF;
END $$;

-- 7. Backfill last_login from login_history
UPDATE user_profiles up
SET last_login = lh.login_at
FROM (
  SELECT user_id, MAX(login_at) as login_at
  FROM login_history
  GROUP BY user_id
) lh
WHERE up.id = lh.user_id AND up.last_login IS NULL;
