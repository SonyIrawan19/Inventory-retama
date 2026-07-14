-- 1. Add email column to user_profiles (mirror from auth.users for query efficiency)
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS email TEXT;

-- Backfill email from auth.users
UPDATE user_profiles up
SET email = au.email
FROM auth.users au
WHERE up.id = au.id AND up.email IS NULL;

-- 2. Add rejected_by column to approvals
ALTER TABLE approvals ADD COLUMN IF NOT EXISTS rejected_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL;
ALTER TABLE approvals ADD COLUMN IF NOT EXISTS rejected_at TIMESTAMPTZ;

-- 3. Drop the old stock_out trigger that reduces stock immediately on insert
-- Stock should only reduce when approval is approved, not on stock_out insert
DROP TRIGGER IF EXISTS trigger_stock_out_update ON stock_out;
DROP FUNCTION IF EXISTS update_stock_on_stock_out();

-- 4. Create RPC function to approve/reject stock out request
-- This creates a stock_out record AND reduces stock in a single transaction
CREATE OR REPLACE FUNCTION approve_stock_out_request(
  p_approval_id UUID,
  p_approved_by UUID,
  p_rejection_reason TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_approval RECORD;
  v_stock_out_id UUID;
  v_current_stock INTEGER;
  v_result JSONB;
BEGIN
  SELECT * INTO v_approval FROM approvals WHERE id = p_approval_id;
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Approval not found');
  END IF;
  
  IF v_approval.status != 'pending' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Approval already processed');
  END IF;
  
  SELECT current_stock INTO v_current_stock FROM spareparts WHERE id = v_approval.sparepart_id;
  
  IF p_rejection_reason IS NULL OR p_rejection_reason = '' THEN
    -- APPROVE flow
    IF v_current_stock < v_approval.quantity THEN
      RETURN jsonb_build_object('success', false, 'error', 'Insufficient stock');
    END IF;
    
    INSERT INTO stock_out (date, sparepart_id, quantity, requester_id, destination, purpose, notes, created_by)
    VALUES (
      CURRENT_DATE,
      v_approval.sparepart_id,
      v_approval.quantity,
      v_approval.requester_id,
      v_approval.destination,
      v_approval.purpose,
      'Approved from approval request',
      p_approved_by
    )
    RETURNING id INTO v_stock_out_id;
    
    UPDATE spareparts
    SET current_stock = current_stock - v_approval.quantity,
        updated_at = NOW()
    WHERE id = v_approval.sparepart_id;
    
    UPDATE approvals
    SET status = 'approved',
        approved_by = p_approved_by,
        approved_at = NOW(),
        stock_out_id = v_stock_out_id,
        updated_at = NOW()
    WHERE id = p_approval_id;
    
    INSERT INTO audit_logs (user_id, role, action, table_name, record_id, description, data_after)
    SELECT
      p_approved_by,
      (SELECT role FROM user_profiles WHERE id = p_approved_by),
      'APPROVE',
      'approvals',
      p_approval_id,
      format('Approval approved: %s pcs %s', v_approval.quantity, (SELECT name FROM spareparts WHERE id = v_approval.sparepart_id)),
      jsonb_build_object('status', 'approved', 'stock_out_id', v_stock_out_id);
    
    INSERT INTO notifications (user_id, type, title, message, related_id, related_table)
    VALUES (
      v_approval.requester_id,
      'approval_approved'::notification_type,
      'Approval Disetujui',
      format('Permintaan barang keluar Anda telah disetujui: %s pcs', v_approval.quantity),
      p_approval_id,
      'approvals'
    );
    
    v_result := jsonb_build_object('success', true, 'action', 'approved', 'stock_out_id', v_stock_out_id);
  ELSE
    -- REJECT flow
    UPDATE approvals
    SET status = 'rejected',
        rejected_by = p_approved_by,
        rejected_at = NOW(),
        rejection_reason = p_rejection_reason,
        updated_at = NOW()
    WHERE id = p_approval_id;
    
    INSERT INTO audit_logs (user_id, role, action, table_name, record_id, description, data_after)
    SELECT
      p_approved_by,
      (SELECT role FROM user_profiles WHERE id = p_approved_by),
      'REJECT',
      'approvals',
      p_approval_id,
      format('Approval rejected: %s pcs %s - Reason: %s', v_approval.quantity, (SELECT name FROM spareparts WHERE id = v_approval.sparepart_id), p_rejection_reason),
      jsonb_build_object('status', 'rejected', 'rejection_reason', p_rejection_reason);
    
    INSERT INTO notifications (user_id, type, title, message, related_id, related_table)
    VALUES (
      v_approval.requester_id,
      'approval_rejected'::notification_type,
      'Approval Ditolak',
      format('Permintaan barang keluar Anda ditolak: %s', p_rejection_reason),
      p_approval_id,
      'approvals'
    );
    
    v_result := jsonb_build_object('success', true, 'action', 'rejected');
  END IF;
  
  RETURN v_result;
END;
$$;

-- 5. Create RPC function to create stock out request with approval
CREATE OR REPLACE FUNCTION create_stock_out_request(
  p_date DATE,
  p_sparepart_id UUID,
  p_quantity INTEGER,
  p_requester_id UUID,
  p_destination TEXT,
  p_purpose TEXT,
  p_notes TEXT,
  p_created_by UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_current_stock INTEGER;
  v_approval_id UUID;
  v_result JSONB;
BEGIN
  SELECT current_stock INTO v_current_stock FROM spareparts WHERE id = p_sparepart_id;
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Sparepart not found');
  END IF;
  
  IF p_quantity > v_current_stock THEN
    RETURN jsonb_build_object('success', false, 'error', 'Insufficient stock');
  END IF;
  
  INSERT INTO approvals (
    sparepart_id, quantity, requester_id, status,
    purpose, destination
  )
  VALUES (
    p_sparepart_id, p_quantity, p_requester_id, 'pending'::approval_status,
    p_purpose, p_destination
  )
  RETURNING id INTO v_approval_id;
  
  INSERT INTO audit_logs (user_id, role, action, table_name, record_id, description, data_after)
  SELECT
    p_created_by,
    (SELECT role FROM user_profiles WHERE id = p_created_by),
    'INSERT',
    'approvals',
    v_approval_id,
    format('Approval request created: %s pcs sparepart %s', p_quantity, (SELECT name FROM spareparts WHERE id = p_sparepart_id)),
    jsonb_build_object('sparepart_id', p_sparepart_id, 'quantity', p_quantity, 'destination', p_destination, 'purpose', p_purpose);
  
  INSERT INTO notifications (user_id, type, title, message, related_id, related_table)
  SELECT
    id,
    'approval_new'::notification_type,
    'Approval Pending',
    format('Permintaan barang keluar baru: %s pcs %s menunggu approval', p_quantity, (SELECT name FROM spareparts WHERE id = p_sparepart_id)),
    v_approval_id,
    'approvals'
  FROM user_profiles
  WHERE role = 'owner' AND status = 'active';
  
  v_result := jsonb_build_object('success', true, 'approval_id', v_approval_id);
  
  RETURN v_result;
END;
$$;

-- 6. Create helper function to log audit from client
CREATE OR REPLACE FUNCTION log_audit_action(
  p_action TEXT,
  p_table_name TEXT,
  p_record_id UUID,
  p_description TEXT,
  p_data_before JSONB,
  p_data_after JSONB
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_role user_role;
BEGIN
  SELECT role INTO v_role FROM user_profiles WHERE id = v_user_id;
  
  INSERT INTO audit_logs (user_id, role, action, table_name, record_id, description, data_before, data_after)
  VALUES (v_user_id, v_role, p_action, p_table_name, p_record_id, p_description, p_data_before, p_data_after);
END;
$$;

-- 7. Add realtime for audit_logs
ALTER PUBLICATION supabase_realtime ADD TABLE audit_logs;
