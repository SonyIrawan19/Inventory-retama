/*
# Enhance Sparepart Categories, Sparepart Fields, and Maintenance

## Overview
This migration adds all requested sparepart categories (Ban, Oli, Filter, Kampas Kopling, etc.),
seeds jenis sparepart (sparepart_types) per category, adds new fields to spareparts for Ban tracking
(DOT, masa pakai), and enhances maintenance_records with teknisi, biaya, status, kilometer fields.

## Changes

### 1. Categories — Seed all 30+ requested categories
Inserts categories that don't already exist: Ban, Oli, Filter, Kampas Kopling, Kampas Rem, Bearing,
V-Belt, Piston, Ring Piston, Seal, Shockbreaker, Lampu, Kelistrikan, Aki, Baut & Mur, Selang,
Radiator, Water Pump, Fuel Pump, Air Filter, Filter Solar, Filter Oli, Grease, Coolant, Engine Parts,
Brake System, Suspension, Steering, Transmission, Differential, Body Parts, Sparepart Lainnya.
Existing English-named categories are kept (not deleted) for data integrity.

### 2. Spareparts — New fields
- `dot_code` (text, nullable) — DOT manufacturing code for Ban
- `lifespan_months` (integer, nullable) — Masa pakai in months
- `lifespan_km` (integer, nullable) — Masa pakai in KM

### 3. Maintenance Records — New fields
- `kilometer` (integer, nullable) — Odometer reading at maintenance time
- `technician` (text, nullable) — Teknisi name
- `cost` (numeric, nullable, default 0) — Biaya maintenance
- `status` (text, not null, default 'completed') — Status: pending, in_progress, completed, cancelled

### 4. Sparepart Types — Seed jenis per category
Seeds specific types for Ban (Ban Depan, Ban Belakang, Ban Cadangan, Tubeless, Tube Type),
Oli (Oli Mesin, Oli Gardan, Oli Transmisi, Oli Rem), Filter (Filter Oli, Filter Solar, Filter Udara, Filter Kabin),
plus general types for other categories.

### 5. RLS
No new tables — existing RLS policies remain in effect.
New columns inherit existing policies.
*/

-- =========================================================
-- 1. SEED CATEGORIES
-- =========================================================
INSERT INTO categories (name)
VALUES
  ('Ban'),
  ('Oli'),
  ('Filter'),
  ('Kampas Kopling'),
  ('Kampas Rem'),
  ('Bearing'),
  ('V-Belt'),
  ('Piston'),
  ('Ring Piston'),
  ('Seal'),
  ('Shockbreaker'),
  ('Lampu'),
  ('Kelistrikan'),
  ('Aki'),
  ('Baut & Mur'),
  ('Selang'),
  ('Radiator'),
  ('Water Pump'),
  ('Fuel Pump'),
  ('Air Filter'),
  ('Filter Solar'),
  ('Filter Oli'),
  ('Grease'),
  ('Coolant'),
  ('Engine Parts'),
  ('Brake System'),
  ('Suspension'),
  ('Steering'),
  ('Transmission'),
  ('Differential'),
  ('Body Parts'),
  ('Sparepart Lainnya')
ON CONFLICT (name) DO NOTHING;

-- =========================================================
-- 2. ADD NEW FIELDS TO SPAREPARTS
-- =========================================================
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'spareparts' AND column_name = 'dot_code') THEN
    ALTER TABLE spareparts ADD COLUMN dot_code text;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'spareparts' AND column_name = 'lifespan_months') THEN
    ALTER TABLE spareparts ADD COLUMN lifespan_months integer;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'spareparts' AND column_name = 'lifespan_km') THEN
    ALTER TABLE spareparts ADD COLUMN lifespan_km integer;
  END IF;
END $$;

-- =========================================================
-- 3. ADD NEW FIELDS TO MAINTENANCE_RECORDS
-- =========================================================
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'maintenance_records' AND column_name = 'kilometer') THEN
    ALTER TABLE maintenance_records ADD COLUMN kilometer integer;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'maintenance_records' AND column_name = 'technician') THEN
    ALTER TABLE maintenance_records ADD COLUMN technician text;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'maintenance_records' AND column_name = 'cost') THEN
    ALTER TABLE maintenance_records ADD COLUMN cost numeric DEFAULT 0;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'maintenance_records' AND column_name = 'status') THEN
    ALTER TABLE maintenance_records ADD COLUMN status text NOT NULL DEFAULT 'completed';
  END IF;
END $$;

-- =========================================================
-- 4. SEED SPAREPART TYPES (Jenis Sparepart) per Category
-- =========================================================
-- Ban types
INSERT INTO sparepart_types (name)
VALUES
  ('Ban Depan'),
  ('Ban Belakang'),
  ('Ban Cadangan'),
  ('Tubeless'),
  ('Tube Type')
ON CONFLICT (name) DO NOTHING;

-- Oli types
INSERT INTO sparepart_types (name)
VALUES
  ('Oli Mesin'),
  ('Oli Gardan'),
  ('Oli Transmisi'),
  ('Oli Rem')
ON CONFLICT (name) DO NOTHING;

-- Filter types
INSERT INTO sparepart_types (name)
VALUES
  ('Filter Oli'),
  ('Filter Solar'),
  ('Filter Udara'),
  ('Filter Kabin')
ON CONFLICT (name) DO NOTHING;

-- General maintenance replacement types
INSERT INTO sparepart_types (name)
VALUES
  ('Kampas Kopling'),
  ('Kampas Rem'),
  ('Bearing'),
  ('V-Belt'),
  ('Piston'),
  ('Ring Piston'),
  ('Seal'),
  ('Shockbreaker'),
  ('Lampu'),
  ('Aki'),
  ('Radiator'),
  ('Water Pump'),
  ('Fuel Pump'),
  ('Selang'),
  ('Sparepart Lainnya')
ON CONFLICT (name) DO NOTHING;

-- =========================================================
-- 5. ADD REPLACEMENT_TYPE TO MAINTENANCE_ITEMS
-- =========================================================
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'maintenance_items' AND column_name = 'replacement_type') THEN
    ALTER TABLE maintenance_items ADD COLUMN replacement_type text;
  END IF;
END $$;
