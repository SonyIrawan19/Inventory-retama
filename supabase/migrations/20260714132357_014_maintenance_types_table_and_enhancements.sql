/*
# Maintenance Types Table and Enhancements

## Overview
Creates a new `maintenance_types` table for dynamic maintenance type management,
adds `maintenance_type_id` FK to `maintenance_records`, and seeds default types.

## Changes

### 1. New Table: `maintenance_types`
- `id` (uuid, PK)
- `name` (text, unique, not null) — e.g. "Ganti Oli Mesin"
- `description` (text, nullable)
- `default_interval_days` (integer, nullable) — default interval in days
- `default_interval_km` (integer, nullable) — default interval in KM
- `is_active` (boolean, default true)
- `created_at`, `updated_at` (timestamptz)

### 2. Maintenance Records — New FK
- `maintenance_type_id` (uuid, nullable, FK to maintenance_types)

### 3. RLS on maintenance_types
- Admin + Owner: full CRUD
- Employee: read-only

### 4. Seed Data
15 default maintenance types: Ganti Oli Mesin, Ganti Oli Gardan, Ganti Oli Transmisi,
Ganti Filter Oli, Ganti Filter Solar, Ganti Filter Udara, Ganti Kampas Rem,
Ganti Kampas Kopling, Ganti Ban, Ganti Aki, Service Berkala, Tune Up, Overhaul,
Perbaikan Mesin, Perbaikan Kelistrikan, Lainnya.
*/

CREATE TABLE IF NOT EXISTS maintenance_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  description text,
  default_interval_days integer,
  default_interval_km integer,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE maintenance_types ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_maintenance_types" ON maintenance_types;
CREATE POLICY "select_maintenance_types" ON maintenance_types FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "insert_maintenance_types" ON maintenance_types;
CREATE POLICY "insert_maintenance_types" ON maintenance_types FOR INSERT
  TO authenticated WITH CHECK (is_admin_or_owner());

DROP POLICY IF EXISTS "update_maintenance_types" ON maintenance_types;
CREATE POLICY "update_maintenance_types" ON maintenance_types FOR UPDATE
  TO authenticated USING (is_admin_or_owner()) WITH CHECK (is_admin_or_owner());

DROP POLICY IF EXISTS "delete_maintenance_types" ON maintenance_types;
CREATE POLICY "delete_maintenance_types" ON maintenance_types FOR DELETE
  TO authenticated USING (is_admin_or_owner());

-- Add maintenance_type_id FK to maintenance_records
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'maintenance_records' AND column_name = 'maintenance_type_id') THEN
    ALTER TABLE maintenance_records ADD COLUMN maintenance_type_id uuid REFERENCES maintenance_types(id);
  END IF;
END $$;

-- Seed default maintenance types
INSERT INTO maintenance_types (name, description, default_interval_days, default_interval_km)
VALUES
  ('Ganti Oli Mesin', 'Penggantian oli mesin kendaraan', 30, 10000),
  ('Ganti Oli Gardan', 'Penggantian oli gardan', 60, 20000),
  ('Ganti Oli Transmisi', 'Penggantian oli transmisi', 60, 20000),
  ('Ganti Oli Persneleng', 'Penggantian oli persneleng', 90, 30000),
  ('Ganti Filter Oli', 'Penggantian filter oli', 30, 10000),
  ('Ganti Filter Solar', 'Penggantian filter solar', 45, 15000),
  ('Ganti Filter Udara', 'Penggantian filter udara', 60, 20000),
  ('Ganti Filter Kabin', 'Penggantian filter kabin', 180, 40000),
  ('Ganti Kampas Rem', 'Penggantian kampas rem', 90, 30000),
  ('Ganti Kampas Kopling', 'Penggantian kampas kopling', 120, 50000),
  ('Ganti Ban', 'Penggantian ban kendaraan', 365, 50000),
  ('Ganti Aki', 'Penggantian aki kendaraan', 365, 0),
  ('Service Berkala', 'Service berkala kendaraan', 90, 10000),
  ('Tune Up', 'Tune up mesin', 180, 40000),
  ('Overhaul', 'Overhaul mesin', 365, 200000),
  ('Perbaikan Mesin', 'Perbaikan mesin kendaraan', null, null),
  ('Perbaikan Kelistrikan', 'Perbaikan sistem kelistrikan', null, null),
  ('Lainnya', 'Jenis maintenance lainnya', null, null)
ON CONFLICT (name) DO NOTHING;

-- Add trigger for updated_at
CREATE OR REPLACE TRIGGER update_maintenance_types_updated_at
  BEFORE UPDATE ON maintenance_types
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
