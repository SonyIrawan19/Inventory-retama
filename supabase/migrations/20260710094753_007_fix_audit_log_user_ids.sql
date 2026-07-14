-- Fix audit log trigger functions to use auth.uid() as fallback when created_by is null

-- 1. Fix log_stock_in_audit to use auth.uid() as fallback
CREATE OR REPLACE FUNCTION log_stock_in_audit()
RETURNS TRIGGER AS $$
DECLARE
  v_user_id UUID;
BEGIN
  v_user_id := COALESCE(NEW.created_by, auth.uid());
  
  INSERT INTO audit_logs (user_id, role, action, table_name, record_id, description, data_after)
  SELECT 
    v_user_id,
    (SELECT role FROM user_profiles WHERE id = v_user_id),
    'INSERT',
    'stock_in',
    NEW.id,
    format('Barang masuk: %s pcs sparepart %s dari supplier', NEW.quantity, (SELECT name FROM spareparts WHERE id = NEW.sparepart_id)),
    to_jsonb(NEW);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Fix log_stock_out_audit to use auth.uid() as fallback
CREATE OR REPLACE FUNCTION log_stock_out_audit()
RETURNS TRIGGER AS $$
DECLARE
  v_user_id UUID;
BEGIN
  v_user_id := COALESCE(NEW.created_by, auth.uid());
  
  INSERT INTO audit_logs (user_id, role, action, table_name, record_id, description, data_after)
  SELECT 
    v_user_id,
    (SELECT role FROM user_profiles WHERE id = v_user_id),
    'INSERT',
    'stock_out',
    NEW.id,
    format('Barang keluar: %s pcs sparepart %s ke %s', NEW.quantity, (SELECT name FROM spareparts WHERE id = NEW.sparepart_id), COALESCE(NEW.destination, 'Internal')),
    to_jsonb(NEW);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Backfill null user_id in audit_logs with the most likely user based on context
-- For stock_in and stock_out records, use the created_by from the referenced record
UPDATE audit_logs al
SET user_id = si.created_by
FROM stock_in si
WHERE al.table_name = 'stock_in' 
  AND al.record_id = si.id 
  AND al.user_id IS NULL
  AND si.created_by IS NOT NULL;

UPDATE audit_logs al
SET user_id = so.created_by
FROM stock_out so
WHERE al.table_name = 'stock_out' 
  AND al.record_id = so.id 
  AND al.user_id IS NULL
  AND so.created_by IS NOT NULL;

-- For any remaining null user_id, try to get from the data_after JSONB
UPDATE audit_logs
SET user_id = (data_after->>'created_by')::UUID
WHERE user_id IS NULL 
  AND data_after->>'created_by' IS NOT NULL
  AND (data_after->>'created_by')::UUID IS NOT NULL;

-- 4. Update last_activity for user_profiles on login
CREATE OR REPLACE FUNCTION update_last_activity_on_login()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE user_profiles
  SET last_activity = NOW(),
      last_login = NOW()
  WHERE id = NEW.user_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_update_last_activity ON login_history;
CREATE TRIGGER trigger_update_last_activity
  AFTER INSERT ON login_history
  FOR EACH ROW EXECUTE FUNCTION update_last_activity_on_login();
