/*
# 017_add_maintenance_item_delete_trigger

## Problem
`maintenance_items` has an AFTER INSERT trigger (`process_maintenance_item`) that creates
a `stock_out` entry (deducting sparepart stock). But there is NO AFTER DELETE trigger to
reverse this. So when `useUpdateMaintenance` deletes old items and re-inserts new ones,
stock is double-deducted: old stock_out entries remain, and new ones are created.

## Fix
Add an AFTER DELETE trigger on `maintenance_items` that:
1. Finds and deletes the corresponding `stock_out` entry (matching sparepart_id + purpose = maintenance type)
2. The `stock_out` DELETE will fire the `update_stock_on_stock_in`-style trigger... actually no,
   stock_out INSERT deducts stock via `update_stock_on_stock_out`. There's no reverse trigger on
   stock_out DELETE. So we need to manually restore stock.
3. Restore `spareparts.current_stock` by the deleted item's quantity.

## Approach
Create `reverse_maintenance_item()` function that:
- Finds the stock_out record linked to this maintenance_item (by sparepart_id, quantity, and
  notes matching 'Maintenance %')
- Deletes that stock_out record
- Restores sparepart stock
- Logs audit entry
*/

CREATE OR REPLACE FUNCTION public.reverse_maintenance_item()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
  v_vehicle_id UUID;
  v_created_by UUID;
  v_maintenance_type TEXT;
  v_sparepart_name TEXT;
  v_stock_out_id UUID;
BEGIN
  -- Get maintenance record info
  SELECT vehicle_id, created_by, type
  INTO v_vehicle_id, v_created_by, v_maintenance_type
  FROM maintenance_records
  WHERE id = OLD.maintenance_record_id;

  SELECT name INTO v_sparepart_name FROM spareparts WHERE id = OLD.sparepart_id;

  -- Find the stock_out record created by the maintenance item trigger.
  -- Match by sparepart_id, quantity, purpose = maintenance_type, and destination = 'Maintenance'
  SELECT id INTO v_stock_out_id
  FROM stock_out
  WHERE sparepart_id = OLD.sparepart_id
    AND quantity = OLD.quantity
    AND purpose = v_maintenance_type
    AND destination = 'Maintenance'
  ORDER BY created_at DESC
  LIMIT 1;

  -- Delete the stock_out record (this will NOT auto-restore stock since there's no reverse trigger)
  IF v_stock_out_id IS NOT NULL THEN
    DELETE FROM stock_out WHERE id = v_stock_out_id;
  END IF;

  -- Restore sparepart stock
  UPDATE spareparts
  SET current_stock = current_stock + OLD.quantity
  WHERE id = OLD.sparepart_id;

  -- Audit log
  INSERT INTO audit_logs (user_id, role, action, table_name, record_id, description, data_before)
  SELECT
    v_created_by,
    (SELECT role FROM user_profiles WHERE id = v_created_by),
    'MAINTENANCE_DELETE',
    'maintenance_items',
    OLD.id,
    format('Maintenance item deleted: %s pcs %s (stock restored)', OLD.quantity, v_sparepart_name),
    to_jsonb(OLD);

  RETURN OLD;
END;
$function$;

-- Add the AFTER DELETE trigger
DROP TRIGGER IF EXISTS trigger_maintenance_item_delete ON maintenance_items;
CREATE TRIGGER trigger_maintenance_item_delete
  AFTER DELETE ON maintenance_items
  FOR EACH ROW EXECUTE FUNCTION reverse_maintenance_item();
