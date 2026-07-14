
-- Drop the old approval-based RPC
DROP FUNCTION IF EXISTS create_stock_out_request(date, uuid, integer, uuid, text, text, text, uuid);

-- New direct stock-out function: inserts into stock_out and decrements stock atomically
CREATE OR REPLACE FUNCTION create_direct_stock_out(
  p_date         date,
  p_sparepart_id uuid,
  p_quantity     integer,
  p_requester_id uuid,
  p_destination  text,
  p_purpose      text,
  p_notes        text,
  p_created_by   uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_current_stock integer;
  v_stock_out_id  uuid;
BEGIN
  -- Lock row and check stock
  SELECT current_stock INTO v_current_stock
  FROM spareparts
  WHERE id = p_sparepart_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Sparepart tidak ditemukan');
  END IF;

  IF p_quantity > v_current_stock THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', format('Stok tidak cukup. Stok tersedia: %s', v_current_stock)
    );
  END IF;

  -- Insert stock_out record
  INSERT INTO stock_out (date, sparepart_id, quantity, requester_id, destination, purpose, notes, created_by)
  VALUES (p_date, p_sparepart_id, p_quantity, p_requester_id, p_destination, p_purpose, p_notes, p_created_by)
  RETURNING id INTO v_stock_out_id;

  -- Decrement stock
  UPDATE spareparts
  SET current_stock = current_stock - p_quantity,
      updated_at    = NOW()
  WHERE id = p_sparepart_id;

  -- Audit log
  INSERT INTO audit_logs (user_id, role, action, table_name, record_id, description, data_after)
  SELECT
    p_created_by,
    (SELECT role FROM user_profiles WHERE id = p_created_by),
    'INSERT',
    'stock_out',
    v_stock_out_id,
    format('Barang keluar: %s pcs %s ke %s',
      p_quantity,
      (SELECT name FROM spareparts WHERE id = p_sparepart_id),
      COALESCE(p_destination, 'Internal')
    ),
    jsonb_build_object(
      'sparepart_id', p_sparepart_id,
      'quantity',     p_quantity,
      'destination',  p_destination,
      'purpose',      p_purpose
    );

  RETURN jsonb_build_object('success', true, 'stock_out_id', v_stock_out_id);
END;
$$;
