/*
# Fleet, Maintenance, Reminder & Expenses Modules

## Overview
Menambahkan modul baru untuk sistem Inventory + Fleet Maintenance:
- Jenis Truck (master)
- Jenis Sparepart (master, terpisah dari kategori lama)
- Data Sopir
- Data Kendaraan
- Maintenance (4 jenis: Oli Mesin, Oli Gardan, Oli Persneleng, Filter)
- Reminder Maintenance (interval per jenis)
- Pengeluaran Per Truck
- Pengeluaran Operasional

Tidak menghapus tabel lama. Menambah kolom baru pada spareparts (nullable) agar data lama tetap valid.

## New Tables
1. truck_types          - master jenis truck (FAW, Nissan, Volvo, Foton, dst)
2. sparepart_types      - master jenis sparepart (Mesin, Gardan, Persneleng, Rem, Filter, Kelistrikan, Suspensi, Body)
3. drivers              - data sopir
4. vehicles             - data kendaraan, relasi ke truck_types & drivers
5. maintenance_records  - header maintenance per kendaraan + jenis
6. maintenance_items    - detail sparepart & jumlah yang dipakai pada maintenance
7. maintenance_intervals- setting interval reminder per jenis maintenance (global)
8. expenses_truck       - pengeluaran per truck
9. expenses_operational - pengeluaran operasional kantor

## Modified Tables
- spareparts: tambah truck_type_id (nullable), sparepart_type_id (nullable)
  Kolom nullable agar data sparepart lama tidak rusak.

## Security
- RLS diaktifkan pada semua tabel baru.
- Owner & Admin: full CRUD (mengikuti pola is_admin_or_owner()).
- Employee: read-only pada master/fleet/maintenance/expenses (melihat data sesuai hak akses).
- Audit log insert diizinkan untuk semua authenticated (mengikuti pola lama).

## Triggers
- maintenance_items INSERT -> kurangi stok sparepart + insert stock_out + audit log
- expenses_truck INSERT -> audit log
- expenses_operational INSERT -> audit log
- vehicles/drivers/truck_types/sparepart_types CRUD -> audit log

## Important Notes
1. Maintenance otomatis mengurangi stok sparepart dan mencatat barang keluar.
2. Reminder dihitung dari tanggal maintenance terakhir + interval per jenis.
3. Pengeluaran otomatis masuk rekap bulanan (dihitung dari query bulan/tahun).
4. Semua foreign key ON DELETE SET NULL untuk referensi master (agar hapus master tidak rusak transaksi), kecuali maintenance_items -> maintenance_records pakai CASCADE.
*/

-- ============================================================
-- 1. TRUCK TYPES (Jenis Truck)
-- ============================================================
CREATE TABLE IF NOT EXISTS truck_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE truck_types ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "owner_admin_truck_types" ON truck_types;
CREATE POLICY "owner_admin_truck_types" ON truck_types
  FOR ALL TO authenticated
  USING (is_admin_or_owner())
  WITH CHECK (is_admin_or_owner());

DROP POLICY IF EXISTS "employee_read_truck_types" ON truck_types;
CREATE POLICY "employee_read_truck_types" ON truck_types
  FOR SELECT TO authenticated
  USING (true);

-- ============================================================
-- 2. SPAREPART TYPES (Jenis Sparepart)
-- ============================================================
CREATE TABLE IF NOT EXISTS sparepart_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE sparepart_types ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "owner_admin_sparepart_types" ON sparepart_types;
CREATE POLICY "owner_admin_sparepart_types" ON sparepart_types
  FOR ALL TO authenticated
  USING (is_admin_or_owner())
  WITH CHECK (is_admin_or_owner());

DROP POLICY IF EXISTS "employee_read_sparepart_types" ON sparepart_types;
CREATE POLICY "employee_read_sparepart_types" ON sparepart_types
  FOR SELECT TO authenticated
  USING (true);

-- ============================================================
-- 3. DRIVERS (Data Sopir)
-- ============================================================
CREATE TABLE IF NOT EXISTS drivers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  phone TEXT,
  address TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "owner_admin_drivers" ON drivers;
CREATE POLICY "owner_admin_drivers" ON drivers
  FOR ALL TO authenticated
  USING (is_admin_or_owner())
  WITH CHECK (is_admin_or_owner());

DROP POLICY IF EXISTS "employee_read_drivers" ON drivers;
CREATE POLICY "employee_read_drivers" ON drivers
  FOR SELECT TO authenticated
  USING (true);

-- ============================================================
-- 4. VEHICLES (Data Kendaraan)
-- ============================================================
CREATE TABLE IF NOT EXISTS vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  police_number TEXT NOT NULL,
  truck_type_id UUID REFERENCES truck_types(id) ON DELETE SET NULL,
  truck_brand TEXT,
  year INTEGER,
  driver_id UUID REFERENCES drivers(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'active',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "owner_admin_vehicles" ON vehicles;
CREATE POLICY "owner_admin_vehicles" ON vehicles
  FOR ALL TO authenticated
  USING (is_admin_or_owner())
  WITH CHECK (is_admin_or_owner());

DROP POLICY IF EXISTS "employee_read_vehicles" ON vehicles;
CREATE POLICY "employee_read_vehicles" ON vehicles
  FOR SELECT TO authenticated
  USING (true);

-- ============================================================
-- 5. MAINTENANCE RECORDS (Header Maintenance)
-- ============================================================
-- type: 'oli_mesin' | 'oli_gardan' | 'oli_persneleng' | 'filter'
CREATE TABLE IF NOT EXISTS maintenance_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number TEXT NOT NULL,
  vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE RESTRICT,
  driver_id UUID REFERENCES drivers(id) ON DELETE SET NULL,
  truck_type_id UUID REFERENCES truck_types(id) ON DELETE SET NULL,
  type TEXT NOT NULL,
  maintenance_date DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT,
  created_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE maintenance_records ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "owner_admin_maintenance" ON maintenance_records;
CREATE POLICY "owner_admin_maintenance" ON maintenance_records
  FOR ALL TO authenticated
  USING (is_admin_or_owner())
  WITH CHECK (is_admin_or_owner());

DROP POLICY IF EXISTS "employee_read_maintenance" ON maintenance_records;
CREATE POLICY "employee_read_maintenance" ON maintenance_records
  FOR SELECT TO authenticated
  USING (true);

-- ============================================================
-- 6. MAINTENANCE ITEMS (Detail sparepart pada maintenance)
-- ============================================================
CREATE TABLE IF NOT EXISTS maintenance_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  maintenance_record_id UUID NOT NULL REFERENCES maintenance_records(id) ON DELETE CASCADE,
  sparepart_id UUID NOT NULL REFERENCES spareparts(id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE maintenance_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "owner_admin_maintenance_items" ON maintenance_items;
CREATE POLICY "owner_admin_maintenance_items" ON maintenance_items
  FOR ALL TO authenticated
  USING (is_admin_or_owner())
  WITH CHECK (is_admin_or_owner());

DROP POLICY IF EXISTS "employee_read_maintenance_items" ON maintenance_items;
CREATE POLICY "employee_read_maintenance_items" ON maintenance_items
  FOR SELECT TO authenticated
  USING (true);

-- ============================================================
-- 7. MAINTENANCE INTERVALS (Reminder setting per jenis)
-- ============================================================
-- Satuan interval: hari. Default sesuai contoh.
CREATE TABLE IF NOT EXISTS maintenance_intervals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type TEXT NOT NULL UNIQUE,
  interval_days INTEGER NOT NULL DEFAULT 30,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE maintenance_intervals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "owner_admin_intervals" ON maintenance_intervals;
CREATE POLICY "owner_admin_intervals" ON maintenance_intervals
  FOR ALL TO authenticated
  USING (is_admin_or_owner())
  WITH CHECK (is_admin_or_owner());

DROP POLICY IF EXISTS "employee_read_intervals" ON maintenance_intervals;
CREATE POLICY "employee_read_intervals" ON maintenance_intervals
  FOR SELECT TO authenticated
  USING (true);

-- Seed default intervals
INSERT INTO maintenance_intervals (type, interval_days) VALUES
  ('oli_mesin', 30),
  ('oli_gardan', 60),
  ('oli_persneleng', 90),
  ('filter', 180)
ON CONFLICT (type) DO NOTHING;

-- ============================================================
-- 8. EXPENSES TRUCK (Pengeluaran Per Truck)
-- ============================================================
CREATE TABLE IF NOT EXISTS expenses_truck (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number TEXT NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  vehicle_id UUID REFERENCES vehicles(id) ON DELETE SET NULL,
  driver_id UUID REFERENCES drivers(id) ON DELETE SET NULL,
  truck_type_id UUID REFERENCES truck_types(id) ON DELETE SET NULL,
  expense_type TEXT NOT NULL,
  amount DECIMAL(15,2) NOT NULL,
  notes TEXT,
  created_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE expenses_truck ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "owner_admin_expenses_truck" ON expenses_truck;
CREATE POLICY "owner_admin_expenses_truck" ON expenses_truck
  FOR ALL TO authenticated
  USING (is_admin_or_owner())
  WITH CHECK (is_admin_or_owner());

DROP POLICY IF EXISTS "employee_read_expenses_truck" ON expenses_truck;
CREATE POLICY "employee_read_expenses_truck" ON expenses_truck
  FOR SELECT TO authenticated
  USING (true);

-- ============================================================
-- 9. EXPENSES OPERATIONAL (Pengeluaran Operasional)
-- ============================================================
CREATE TABLE IF NOT EXISTS expenses_operational (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number TEXT NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  category TEXT NOT NULL,
  amount DECIMAL(15,2) NOT NULL,
  notes TEXT,
  created_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE expenses_operational ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "owner_admin_expenses_operational" ON expenses_operational;
CREATE POLICY "owner_admin_expenses_operational" ON expenses_operational
  FOR ALL TO authenticated
  USING (is_admin_or_owner())
  WITH CHECK (is_admin_or_owner());

DROP POLICY IF EXISTS "employee_read_expenses_operational" ON expenses_operational;
CREATE POLICY "employee_read_expenses_operational" ON expenses_operational
  FOR SELECT TO authenticated
  USING (true);

-- ============================================================
-- MODIFY SPAREPARTS: add truck_type_id & sparepart_type_id (nullable)
-- ============================================================
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                 WHERE table_name = 'spareparts' AND column_name = 'truck_type_id') THEN
    ALTER TABLE spareparts ADD COLUMN truck_type_id UUID REFERENCES truck_types(id) ON DELETE SET NULL;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                 WHERE table_name = 'spareparts' AND column_name = 'sparepart_type_id') THEN
    ALTER TABLE spareparts ADD COLUMN sparepart_type_id UUID REFERENCES sparepart_types(id) ON DELETE SET NULL;
  END IF;
END $$;

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_vehicles_police ON vehicles(police_number);
CREATE INDEX IF NOT EXISTS idx_vehicles_driver ON vehicles(driver_id);
CREATE INDEX IF NOT EXISTS idx_vehicles_truck_type ON vehicles(truck_type_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_vehicle ON maintenance_records(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_date ON maintenance_records(maintenance_date);
CREATE INDEX IF NOT EXISTS idx_maintenance_type ON maintenance_records(type);
CREATE INDEX IF NOT EXISTS idx_maintenance_items_record ON maintenance_items(maintenance_record_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_items_sparepart ON maintenance_items(sparepart_id);
CREATE INDEX IF NOT EXISTS idx_expenses_truck_date ON expenses_truck(date);
CREATE INDEX IF NOT EXISTS idx_expenses_truck_vehicle ON expenses_truck(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_expenses_operational_date ON expenses_operational(date);
CREATE INDEX IF NOT EXISTS idx_spareparts_truck_type ON spareparts(truck_type_id);
CREATE INDEX IF NOT EXISTS idx_spareparts_sparepart_type ON spareparts(sparepart_type_id);

-- ============================================================
-- updated_at triggers for new tables
-- ============================================================
DO $$
DECLARE
  t TEXT;
BEGIN
  FOR t IN SELECT unnest(ARRAY['truck_types','sparepart_types','drivers','vehicles','maintenance_records','expenses_truck','expenses_operational'])
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS update_%s_updated_at ON %s', t, t);
    EXECUTE format('CREATE TRIGGER update_%s_updated_at BEFORE UPDATE ON %s FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()', t, t);
  END LOOP;
END $$;

-- ============================================================
-- TRIGGER: maintenance_items INSERT
--   - kurangi stok sparepart
--   - insert stock_out (agar masuk riwayat barang keluar + trigger stok lama)
--   Catatan: kita kurangi stok manual di sini DAN insert stock_out.
--   Karena trigger stock_out lama juga mengurangi stok, kita gunakan pendekatan:
--   insert stock_out saja (trigger lama akan kurangi stok + audit + suspicious check).
--   Jadi TIDAK perlu kurangi stok manual di sini untuk menghindari double decrement.
-- ============================================================
CREATE OR REPLACE FUNCTION process_maintenance_item()
RETURNS TRIGGER AS $$
DECLARE
  v_vehicle_id UUID;
  v_created_by UUID;
  v_maintenance_type TEXT;
  v_sparepart_name TEXT;
BEGIN
  SELECT vehicle_id, created_by, type INTO v_vehicle_id, v_created_by, v_maintenance_type
  FROM maintenance_records WHERE id = NEW.maintenance_record_id;

  SELECT name INTO v_sparepart_name FROM spareparts WHERE id = NEW.sparepart_id;

  -- Insert stock_out (trigger lama otomatis: kurangi stok + audit + suspicious check)
  INSERT INTO stock_out (date, sparepart_id, quantity, created_by, destination, purpose, notes)
  VALUES (
    (SELECT maintenance_date FROM maintenance_records WHERE id = NEW.maintenance_record_id),
    NEW.sparepart_id,
    NEW.quantity,
    v_created_by,
    'Maintenance',
    v_maintenance_type,
    format('Maintenance %s - %s', v_maintenance_type, v_sparepart_name)
  );

  -- Audit log khusus maintenance
  INSERT INTO audit_logs (user_id, role, action, table_name, record_id, description, data_after)
  SELECT
    v_created_by,
    (SELECT role FROM user_profiles WHERE id = v_created_by),
    'MAINTENANCE',
    'maintenance_items',
    NEW.id,
    format('Maintenance %s: pakai %s pcs %s', v_maintenance_type, NEW.quantity, v_sparepart_name),
    to_jsonb(NEW);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_maintenance_item_process ON maintenance_items;
CREATE TRIGGER trigger_maintenance_item_process
  AFTER INSERT ON maintenance_items
  FOR EACH ROW EXECUTE FUNCTION process_maintenance_item();

-- ============================================================
-- TRIGGER: audit log untuk master baru (insert/update/delete)
-- ============================================================
CREATE OR REPLACE FUNCTION log_master_audit()
RETURNS TRIGGER AS $$
DECLARE
  v_action TEXT;
  v_table TEXT;
  v_user UUID;
BEGIN
  v_table := TG_ARGV[0];
  IF TG_OP = 'INSERT' THEN v_action := 'INSERT';
  ELSIF TG_OP = 'UPDATE' THEN v_action := 'UPDATE';
  ELSIF TG_OP = 'DELETE' THEN v_action := 'DELETE';
  END IF;
  v_user := NULLIF(current_setting('app.current_user_id', true), '')::uuid;

  INSERT INTO audit_logs (user_id, role, action, table_name, record_id, description, data_before, data_after)
  SELECT
    v_user,
    (SELECT role FROM user_profiles WHERE id = v_user),
    v_action,
    v_table,
    COALESCE(NEW.id, OLD.id),
    format('%s %s', v_action, v_table),
    CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE NULL END,
    CASE WHEN TG_OP = 'INSERT' THEN to_jsonb(NEW) WHEN TG_OP = 'UPDATE' THEN to_jsonb(NEW) ELSE NULL END;

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_audit_truck_types ON truck_types;
CREATE TRIGGER trigger_audit_truck_types
  AFTER INSERT OR UPDATE OR DELETE ON truck_types
  FOR EACH ROW EXECUTE FUNCTION log_master_audit('truck_types');

DROP TRIGGER IF EXISTS trigger_audit_sparepart_types ON sparepart_types;
CREATE TRIGGER trigger_audit_sparepart_types
  AFTER INSERT OR UPDATE OR DELETE ON sparepart_types
  FOR EACH ROW EXECUTE FUNCTION log_master_audit('sparepart_types');

DROP TRIGGER IF EXISTS trigger_audit_drivers ON drivers;
CREATE TRIGGER trigger_audit_drivers
  AFTER INSERT OR UPDATE OR DELETE ON drivers
  FOR EACH ROW EXECUTE FUNCTION log_master_audit('drivers');

DROP TRIGGER IF EXISTS trigger_audit_vehicles ON vehicles;
CREATE TRIGGER trigger_audit_vehicles
  AFTER INSERT OR UPDATE OR DELETE ON vehicles
  FOR EACH ROW EXECUTE FUNCTION log_master_audit('vehicles');

DROP TRIGGER IF EXISTS trigger_audit_maintenance ON maintenance_records;
CREATE TRIGGER trigger_audit_maintenance
  AFTER INSERT OR UPDATE OR DELETE ON maintenance_records
  FOR EACH ROW EXECUTE FUNCTION log_master_audit('maintenance_records');

-- ============================================================
-- TRIGGER: audit log untuk pengeluaran
-- ============================================================
CREATE OR REPLACE FUNCTION log_expense_audit()
RETURNS TRIGGER AS $$
DECLARE
  v_user UUID;
  v_table TEXT;
BEGIN
  v_table := TG_ARGV[0];
  v_user := NULLIF(current_setting('app.current_user_id', true), '')::uuid;

  INSERT INTO audit_logs (user_id, role, action, table_name, record_id, description, data_after)
  SELECT
    v_user,
    (SELECT role FROM user_profiles WHERE id = v_user),
    'INSERT',
    v_table,
    NEW.id,
    format('Pengeluaran %s: Rp %s', v_table, round(NEW.amount)),
    to_jsonb(NEW);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_audit_expenses_truck ON expenses_truck;
CREATE TRIGGER trigger_audit_expenses_truck
  AFTER INSERT ON expenses_truck
  FOR EACH ROW EXECUTE FUNCTION log_expense_audit('expenses_truck');

DROP TRIGGER IF EXISTS trigger_audit_expenses_operational ON expenses_operational;
CREATE TRIGGER trigger_audit_expenses_operational
  AFTER INSERT ON expenses_operational
  FOR EACH ROW EXECUTE FUNCTION log_expense_audit('expenses_operational');

-- ============================================================
-- REALTIME (opsional, untuk notifikasi dashboard)
-- ============================================================
ALTER PUBLICATION supabase_realtime ADD TABLE maintenance_records;
ALTER PUBLICATION supabase_realtime ADD TABLE expenses_truck;
ALTER PUBLICATION supabase_realtime ADD TABLE expenses_operational;
ALTER PUBLICATION supabase_realtime ADD TABLE vehicles;
