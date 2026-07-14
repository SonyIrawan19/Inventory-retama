/*
# Add vehicle_id & driver_id to stock_in/stock_out + Edit/Delete RPCs

## Changes

### 1. New Columns
- `stock_in.vehicle_id` (uuid, nullable) — FK to vehicles(id) ON DELETE SET NULL
- `stock_in.driver_id` (uuid, nullable) — FK to drivers(id) ON DELETE SET NULL
- `stock_out.vehicle_id` (uuid, nullable) — FK to vehicles(id) ON DELETE SET NULL
- `stock_out.driver_id` (uuid, nullable) — FK to drivers(id) ON DELETE SET NULL

### 2. New RPC Functions
- `update_stock_out(p_id, p_date, p_sparepart_id, p_quantity, p_requester_id, p_destination, p_purpose, p_notes, p_vehicle_id, p_driver_id, p_created_by)`
  - Adjusts sparepart stock by the delta between old and new quantity (adds back old, subtracts new).
  - Updates the stock_out row.
  - Logs to audit_logs.
  - Returns jsonb with success boolean.
- `delete_stock_out(p_id, p_created_by)`
  - Adds the quantity back to sparepart.current_stock.
  - Deletes the stock_out row.
  - Logs to audit_logs.
  - Returns jsonb with success boolean.
- `update_stock_in(p_id, p_date, p_supplier_id, p_sparepart_id, p_quantity, p_buy_price, p_invoice_number, p_notes, p_vehicle_id, p_driver_id, p_created_by)`
  - Adjusts sparepart stock by the delta between old and new quantity.
  - Updates the stock_in row.
  - Logs to audit_logs.
  - Returns jsonb with success boolean.
- `delete_stock_in(p_id, p_created_by)`
  - Subtracts the quantity from sparepart.current_stock (stock reversal).
  - Deletes the stock_in row.
  - Logs to audit_logs.
  - Returns jsonb with success boolean.

### 3. Security
- All RPCs run with SECURITY DEFINER so they can update spareparts stock regardless of RLS.
- No new tables created. No RLS policy changes needed (existing policies already cover UPDATE and DELETE).

### 4. Important Notes
- The RPCs use FOR UPDATE row locks on spareparts to prevent concurrent stock corruption.
- Stock adjustments are calculated as deltas so editing quantity correctly reflects in inventory.
- All functions are idempotent-safe: they check for row existence before proceeding.
*/

-- Add columns to stock_in
ALTER TABLE stock_in ADD COLUMN IF NOT EXISTS vehicle_id uuid REFERENCES vehicles(id) ON DELETE SET NULL;
ALTER TABLE stock_in ADD COLUMN IF NOT EXISTS driver_id uuid REFERENCES drivers(id) ON DELETE SET NULL;

-- Add columns to stock_out
ALTER TABLE stock_out ADD COLUMN IF NOT EXISTS vehicle_id uuid REFERENCES vehicles(id) ON DELETE SET NULL;
ALTER TABLE stock_out ADD COLUMN IF NOT EXISTS driver_id uuid REFERENCES drivers(id) ON DELETE SET NULL;

-- ============================================================
-- UPDATE stock_out RPC
-- ============================================================
CREATE OR REPLACE FUNCTION update_stock_out(
  p_id uuid,
  p_date date,
  p_sparepart_id uuid,
  p_quantity integer,
  p_requester_id uuid,
  p_destination text,
  p_purpose text,
  p_notes text,
  p_vehicle_id uuid,
  p_driver_id uuid,
  p_created_by uuid
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_old_record RECORD;
  v_stock_delta integer;
  v_current_stock integer;
BEGIN
  SELECT * INTO v_old_record FROM stock_out WHERE id = p_id FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Data barang keluar tidak ditemukan');
  END IF;

  -- Calculate stock delta: add back old quantity, subtract new quantity
  v_stock_delta := v_old_record.quantity - p_quantity;

  -- If sparepart changed, we need to restore old sparepart stock and decrement new
  IF v_old_record.sparepart_id <> p_sparepart_id THEN
    -- Restore old sparepart
    UPDATE spareparts
    SET current_stock = current_stock + v_old_record.quantity,
        updated_at = NOW()
    WHERE id = v_old_record.sparepart_id;

    -- Check new sparepart stock
    SELECT current_stock INTO v_current_stock
    FROM spareparts WHERE id = p_sparepart_id FOR UPDATE;

    IF NOT FOUND THEN
      RETURN jsonb_build_object('success', false, 'error', 'Sparepart baru tidak ditemukan');
    END IF;

    IF p_quantity > v_current_stock THEN
      RETURN jsonb_build_object('success', false, 'error', format('Stok sparepart baru tidak cukup. Tersedia: %s', v_current_stock));
    END IF;

    -- Decrement new sparepart
    UPDATE spareparts
    SET current_stock = current_stock - p_quantity,
        updated_at = NOW()
    WHERE id = p_sparepart_id;
  ELSE
    -- Same sparepart: adjust by delta
    IF v_stock_delta <> 0 THEN
      SELECT current_stock INTO v_current_stock
      FROM spareparts WHERE id = p_sparepart_id FOR UPDATE;

      IF v_stock_delta < 0 AND ABS(v_stock_delta) > v_current_stock THEN
        RETURN jsonb_build_object('success', false, 'error', format('Stok tidak cukup. Tersedia: %s', v_current_stock));
      END IF;

      UPDATE spareparts
      SET current_stock = current_stock + v_stock_delta,
          updated_at = NOW()
      WHERE id = p_sparepart_id;
    END IF;
  END IF;

  -- Update the stock_out record
  UPDATE stock_out
  SET date = p_date,
      sparepart_id = p_sparepart_id,
      quantity = p_quantity,
      requester_id = p_requester_id,
      destination = p_destination,
      purpose = p_purpose,
      notes = p_notes,
      vehicle_id = p_vehicle_id,
      driver_id = p_driver_id,
      updated_at = NOW()
  WHERE id = p_id;

  -- Audit log
  INSERT INTO audit_logs (user_id, role, action, table_name, record_id, description, data_after)
  SELECT
    p_created_by,
    (SELECT role FROM user_profiles WHERE id = p_created_by),
    'UPDATE',
    'stock_out',
    p_id,
    format('Edit barang keluar: %s pcs', p_quantity),
    jsonb_build_object(
      'sparepart_id', p_sparepart_id,
      'quantity', p_quantity,
      'destination', p_destination,
      'purpose', p_purpose,
      'vehicle_id', p_vehicle_id,
      'driver_id', p_driver_id
    );

  RETURN jsonb_build_object('success', true, 'id', p_id);
END;
$$;

-- ============================================================
-- DELETE stock_out RPC
-- ============================================================
CREATE OR REPLACE FUNCTION delete_stock_out(
  p_id uuid,
  p_created_by uuid
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_record RECORD;
BEGIN
  SELECT * INTO v_record FROM stock_out WHERE id = p_id FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Data barang keluar tidak ditemukan');
  END IF;

  -- Restore stock
  UPDATE spareparts
  SET current_stock = current_stock + v_record.quantity,
      updated_at = NOW()
  WHERE id = v_record.sparepart_id;

  -- Audit log
  INSERT INTO audit_logs (user_id, role, action, table_name, record_id, description, data_after)
  SELECT
    p_created_by,
    (SELECT role FROM user_profiles WHERE id = p_created_by),
    'DELETE',
    'stock_out',
    p_id,
    format('Hapus barang keluar: %s pcs', v_record.quantity),
    jsonb_build_object(
      'sparepart_id', v_record.sparepart_id,
      'quantity', v_record.quantity
    );

  -- Delete the record
  DELETE FROM stock_out WHERE id = p_id;

  RETURN jsonb_build_object('success', true);
END;
$$;

-- ============================================================
-- UPDATE stock_in RPC
-- ============================================================
CREATE OR REPLACE FUNCTION update_stock_in(
  p_id uuid,
  p_date date,
  p_supplier_id uuid,
  p_sparepart_id uuid,
  p_quantity integer,
  p_buy_price numeric,
  p_invoice_number text,
  p_notes text,
  p_vehicle_id uuid,
  p_driver_id uuid,
  p_created_by uuid
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_old_record RECORD;
  v_stock_delta integer;
  v_current_stock integer;
BEGIN
  SELECT * INTO v_old_record FROM stock_in WHERE id = p_id FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Data barang masuk tidak ditemukan');
  END IF;

  -- Calculate stock delta: subtract old quantity, add new quantity
  v_stock_delta := p_quantity - v_old_record.quantity;

  -- If sparepart changed, subtract old from old sparepart, add new to new sparepart
  IF v_old_record.sparepart_id <> p_sparepart_id THEN
    -- Remove old quantity from old sparepart
    UPDATE spareparts
    SET current_stock = GREATEST(current_stock - v_old_record.quantity, 0),
        updated_at = NOW()
    WHERE id = v_old_record.sparepart_id;

    -- Add new quantity to new sparepart
    UPDATE spareparts
    SET current_stock = current_stock + p_quantity,
        updated_at = NOW()
    WHERE id = p_sparepart_id;
  ELSE
    -- Same sparepart: adjust by delta
    IF v_stock_delta <> 0 THEN
      UPDATE spareparts
      SET current_stock = GREATEST(current_stock + v_stock_delta, 0),
          updated_at = NOW()
      WHERE id = p_sparepart_id;
    END IF;
  END IF;

  -- Update the stock_in record
  UPDATE stock_in
  SET date = p_date,
      supplier_id = p_supplier_id,
      sparepart_id = p_sparepart_id,
      quantity = p_quantity,
      buy_price = p_buy_price,
      invoice_number = p_invoice_number,
      notes = p_notes,
      vehicle_id = p_vehicle_id,
      driver_id = p_driver_id,
      updated_at = NOW()
  WHERE id = p_id;

  -- Audit log
  INSERT INTO audit_logs (user_id, role, action, table_name, record_id, description, data_after)
  SELECT
    p_created_by,
    (SELECT role FROM user_profiles WHERE id = p_created_by),
    'UPDATE',
    'stock_in',
    p_id,
    format('Edit barang masuk: %s pcs', p_quantity),
    jsonb_build_object(
      'sparepart_id', p_sparepart_id,
      'quantity', p_quantity,
      'buy_price', p_buy_price,
      'supplier_id', p_supplier_id,
      'vehicle_id', p_vehicle_id,
      'driver_id', p_driver_id
    );

  RETURN jsonb_build_object('success', true, 'id', p_id);
END;
$$;

-- ============================================================
-- DELETE stock_in RPC
-- ============================================================
CREATE OR REPLACE FUNCTION delete_stock_in(
  p_id uuid,
  p_created_by uuid
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_record RECORD;
BEGIN
  SELECT * INTO v_record FROM stock_in WHERE id = p_id FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Data barang masuk tidak ditemukan');
  END IF;

  -- Reverse the stock addition
  UPDATE spareparts
  SET current_stock = GREATEST(current_stock - v_record.quantity, 0),
      updated_at = NOW()
  WHERE id = v_record.sparepart_id;

  -- Audit log
  INSERT INTO audit_logs (user_id, role, action, table_name, record_id, description, data_after)
  SELECT
    p_created_by,
    (SELECT role FROM user_profiles WHERE id = p_created_by),
    'DELETE',
    'stock_in',
    p_id,
    format('Hapus barang masuk: %s pcs', v_record.quantity),
    jsonb_build_object(
      'sparepart_id', v_record.sparepart_id,
      'quantity', v_record.quantity
    );

  -- Delete the record
  DELETE FROM stock_in WHERE id = p_id;

  RETURN jsonb_build_object('success', true);
END;
$$;
