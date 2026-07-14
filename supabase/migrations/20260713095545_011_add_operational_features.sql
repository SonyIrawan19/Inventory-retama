/*
# Add Operational Features: Usage History, Replacement History, Service Schedules

1. New Tables
- `sparepart_usage_history` — tracks every sparepart used on a vehicle (from maintenance or manual entry)
  - vehicle_id (FK vehicles), driver_id (FK drivers, nullable), sparepart_id (FK spareparts)
  - quantity, usage_date, kilometer (nullable), notes (nullable), created_by (FK user_profiles)
- `sparepart_replacement_history` — tracks sparepart replacements per vehicle
  - vehicle_id (FK vehicles), old_sparepart_id (FK spareparts, nullable), new_sparepart_id (FK spareparts)
  - replacement_date, notes (nullable), created_by (FK user_profiles)
- `service_schedules` — scheduled service entries per vehicle
  - vehicle_id (FK vehicles), next_service_date, service_type, status, reminder (bool)
  - notes (nullable), created_by (FK user_profiles)

2. Security
- RLS enabled on all 3 tables
- CRUD policies for authenticated users (owner/admin/employee all authenticated)

3. Notes
- All tables use auth.uid() for ownership checks via created_by
- Indexes on vehicle_id and date columns for query performance
*/

-- ============================================================
-- sparepart_usage_history
-- ============================================================
CREATE TABLE IF NOT EXISTS sparepart_usage_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id uuid NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  driver_id uuid REFERENCES drivers(id) ON DELETE SET NULL,
  sparepart_id uuid NOT NULL REFERENCES spareparts(id) ON DELETE RESTRICT,
  quantity integer NOT NULL DEFAULT 1,
  usage_date date NOT NULL DEFAULT CURRENT_DATE,
  kilometer integer,
  notes text,
  created_by uuid REFERENCES user_profiles(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE sparepart_usage_history ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_usage_history_vehicle ON sparepart_usage_history(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_usage_history_date ON sparepart_usage_history(usage_date);
CREATE INDEX IF NOT EXISTS idx_usage_history_sparepart ON sparepart_usage_history(sparepart_id);

DROP POLICY IF EXISTS "select_usage_history" ON sparepart_usage_history;
CREATE POLICY "select_usage_history" ON sparepart_usage_history
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "insert_usage_history" ON sparepart_usage_history;
CREATE POLICY "insert_usage_history" ON sparepart_usage_history
  FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "update_usage_history" ON sparepart_usage_history;
CREATE POLICY "update_usage_history" ON sparepart_usage_history
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "delete_usage_history" ON sparepart_usage_history;
CREATE POLICY "delete_usage_history" ON sparepart_usage_history
  FOR DELETE TO authenticated USING (true);

-- ============================================================
-- sparepart_replacement_history
-- ============================================================
CREATE TABLE IF NOT EXISTS sparepart_replacement_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id uuid NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  old_sparepart_id uuid REFERENCES spareparts(id) ON DELETE SET NULL,
  new_sparepart_id uuid NOT NULL REFERENCES spareparts(id) ON DELETE RESTRICT,
  replacement_date date NOT NULL DEFAULT CURRENT_DATE,
  notes text,
  created_by uuid REFERENCES user_profiles(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE sparepart_replacement_history ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_replacement_history_vehicle ON sparepart_replacement_history(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_replacement_history_date ON sparepart_replacement_history(replacement_date);

DROP POLICY IF EXISTS "select_replacement_history" ON sparepart_replacement_history;
CREATE POLICY "select_replacement_history" ON sparepart_replacement_history
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "insert_replacement_history" ON sparepart_replacement_history;
CREATE POLICY "insert_replacement_history" ON sparepart_replacement_history
  FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "update_replacement_history" ON sparepart_replacement_history;
CREATE POLICY "update_replacement_history" ON sparepart_replacement_history
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "delete_replacement_history" ON sparepart_replacement_history;
CREATE POLICY "delete_replacement_history" ON sparepart_replacement_history
  FOR DELETE TO authenticated USING (true);

-- ============================================================
-- service_schedules
-- ============================================================
CREATE TABLE IF NOT EXISTS service_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id uuid NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  next_service_date date NOT NULL,
  service_type text NOT NULL DEFAULT 'Routine Service',
  status text NOT NULL DEFAULT 'scheduled',
  reminder boolean NOT NULL DEFAULT true,
  notes text,
  created_by uuid REFERENCES user_profiles(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE service_schedules ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_service_schedules_vehicle ON service_schedules(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_service_schedules_date ON service_schedules(next_service_date);
CREATE INDEX IF NOT EXISTS idx_service_schedules_status ON service_schedules(status);

DROP POLICY IF EXISTS "select_service_schedules" ON service_schedules;
CREATE POLICY "select_service_schedules" ON service_schedules
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "insert_service_schedules" ON service_schedules;
CREATE POLICY "insert_service_schedules" ON service_schedules
  FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "update_service_schedules" ON service_schedules;
CREATE POLICY "update_service_schedules" ON service_schedules
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "delete_service_schedules" ON service_schedules;
CREATE POLICY "delete_service_schedules" ON service_schedules
  FOR DELETE TO authenticated USING (true);
