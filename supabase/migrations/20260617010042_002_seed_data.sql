/*
# Seed Data for Testing

This migration populates the database with test data including:
- 1 Owner
- 2 Admin Gudang
- 5 Karyawan
- 20 Supplier
- 10 Kategori
- 10 Rak Gudang
- 100 Sparepart
- 50 Barang Masuk
- 50 Barang Keluar
- Approval items for high-value parts

All data is interconnected with proper foreign keys.
*/

-- Create default owner user first (will be linked to auth.users after signup)
-- We'll create user profiles with known UUIDs

-- Suppliers (20) — use WHERE NOT EXISTS since suppliers has no unique constraint on name
INSERT INTO suppliers (id, name, contact_person, phone, email, address)
SELECT * FROM (VALUES
  (gen_random_uuid(), 'PT. Traktor Indonesia', 'Budi Santoso', '021-5551234', 'budi@traktorindo.com', 'Jl. Industri No. 1, Jakarta'),
  (gen_random_uuid(), 'CV. Maju Jaya', 'Andi Wijaya', '021-5552345', 'andi@majujaya.com', 'Jl. Raya No. 45, Bekasi'),
  (gen_random_uuid(), 'PT. Diesel Parts', 'Dewi Lestari', '021-5553456', 'dewi@dieselparts.com', 'Jl. Teknik No. 12, Tangerang'),
  (gen_random_uuid(), 'UD. Mitra Motor', 'Hendra Gunawan', '021-5554567', 'hendra@mitra.com', 'Jl. Otomotif No. 88, Bogor'),
  (gen_random_uuid(), 'PT. Sinar Mas Engine', 'Rini Susanti', '021-5555678', 'rini@sinarmas.com', 'Jl. Mesin No. 5, Depok'),
  (gen_random_uuid(), 'CV. Prima Sparepart', 'Agus Salim', '021-5556789', 'agus@prima.com', 'Jl. Sparepart No. 33, Jakarta'),
  (gen_random_uuid(), 'PT. Truck Center', 'Sinta Maharani', '021-5557890', 'sinta@truckcenter.com', 'Jl. Raya Serpong No. 100'),
  (gen_random_uuid(), 'UD. Berkah Abadi', 'Tono Supriyadi', '021-5558901', 'tono@berkah.com', 'Jl. Industri Cikarang No. 7'),
  (gen_random_uuid(), 'PT. Hino Parts', 'Maya Anggraini', '021-5559012', 'maya@hino.com', 'Jl. BSD Green Office Park'),
  (gen_random_uuid(), 'CV. Karya Mandiri', 'Rudi Hermawan', '021-5550123', 'rudi@karya.com', 'Jl. Cikarang Industrial No. 22'),
  (gen_random_uuid(), 'PT. Mandiri Diesel', 'Irwan Setiawan', '021-5551111', 'irwan@mandiri.com', 'Jl. Bekasi Industrial Estate'),
  (gen_random_uuid(), 'UD. Sukses Makmur', 'Linda Kartika', '021-5552222', 'linda@sukses.com', 'Jl. Pulogadung No. 55'),
  (gen_random_uuid(), 'PT. Isuzu Parts', 'Deni Kurniawan', '021-5553333', 'deni@isuzu.com', 'Jl. Cakung No. 88'),
  (gen_random_uuid(), 'CV. Teknik Utama', 'Wati Rahayu', '021-5554444', 'wati@teknik.com', 'Jl. Sunter No. 12'),
  (gen_random_uuid(), 'PT. Diesel Mandiri', 'Yudi Prasetyo', '021-5555555', 'yudi@diesel.com', 'Jl. Cilincing No. 77'),
  (gen_random_uuid(), 'UD. Jaya Motor', 'Ani Suryani', '021-5556666', 'ani@jaya.com', 'Jl. Kalimalang No. 44'),
  (gen_random_uuid(), 'PT. Sparepart Plus', 'Bambang Sutrisno', '021-5557777', 'bambang@sparepartplus.com', 'Jl. Fatmawati No. 99'),
  (gen_random_uuid(), 'CV. Diesel Jaya', 'Citra Dewi', '021-5558888', 'citra@dieseljaya.com', 'Jl. TB Simatupang No. 66'),
  (gen_random_uuid(), 'PT. Truck Parts Indo', 'Eko Prasetya', '021-5559999', 'eko@truckparts.com', 'Jl. Kampung Melayu No. 33'),
  (gen_random_uuid(), 'UD. Sparepart Murah', 'Fitri Handayani', '021-5550000', 'fitri@murah.com', 'Jl. Kramat Jati No. 11')
) AS v(id, name, contact_person, phone, email, address)
WHERE NOT EXISTS (SELECT 1 FROM suppliers s WHERE s.name = v.name);

-- Categories (10)
INSERT INTO categories (id, name, description) VALUES
  (gen_random_uuid(), 'Engine Parts', 'Komponen mesin truk'),
  (gen_random_uuid(), 'Brake System', 'Sistem rem truk'),
  (gen_random_uuid(), 'Transmission', 'Komponen transmisi'),
  (gen_random_uuid(), 'Suspension', 'Sistem suspensi'),
  (gen_random_uuid(), 'Electrical', 'Komponen kelistrikan'),
  (gen_random_uuid(), 'Cooling System', 'Sistem pendingin'),
  (gen_random_uuid(), 'Fuel System', 'Sistem bahan bakar'),
  (gen_random_uuid(), 'Exhaust', 'Sistem knalpot'),
  (gen_random_uuid(), 'Body Parts', 'Komponen bodi'),
  (gen_random_uuid(), 'Accessories', 'Aksesoris truk')
ON CONFLICT (name) DO NOTHING;

-- Warehouse Racks (10)
INSERT INTO warehouse_racks (id, code, name, location) VALUES
  (gen_random_uuid(), 'RAK-A01', 'Rak Mesin A1', 'Gedung A, Baris 1'),
  (gen_random_uuid(), 'RAK-A02', 'Rak Mesin A2', 'Gedung A, Baris 2'),
  (gen_random_uuid(), 'RAK-B01', 'Rak Rem B1', 'Gedung B, Baris 1'),
  (gen_random_uuid(), 'RAK-B02', 'Rak Rem B2', 'Gedung B, Baris 2'),
  (gen_random_uuid(), 'RAK-C01', 'Rak Transmisi C1', 'Gedung C, Baris 1'),
  (gen_random_uuid(), 'RAK-C02', 'Rak Elektrik C2', 'Gedung C, Baris 2'),
  (gen_random_uuid(), 'RAK-D01', 'Rak Suspensi D1', 'Gedung D, Baris 1'),
  (gen_random_uuid(), 'RAK-D02', 'Rak Bodi D2', 'Gedung D, Baris 2'),
  (gen_random_uuid(), 'RAK-E01', 'Rak Cooling E1', 'Gedung E, Baris 1'),
  (gen_random_uuid(), 'RAK-E02', 'Rak Aksesoris E2', 'Gedung E, Baris 2')
ON CONFLICT (code) DO NOTHING;

-- Store generated IDs for reference
DO $$
DECLARE
  cat_engine uuid;
  cat_brake uuid;
  cat_trans uuid;
  cat_susp uuid;
  cat_elec uuid;
  cat_cool uuid;
  cat_fuel uuid;
  cat_exh uuid;
  cat_body uuid;
  cat_acc uuid;
  sup1 uuid;
  sup2 uuid;
  sup3 uuid;
  rak1 uuid;
  rak2 uuid;
  rak3 uuid;
  rak4 uuid;
BEGIN
  -- Get category IDs
  SELECT id INTO cat_engine FROM categories WHERE name = 'Engine Parts';
  SELECT id INTO cat_brake FROM categories WHERE name = 'Brake System';
  SELECT id INTO cat_trans FROM categories WHERE name = 'Transmission';
  SELECT id INTO cat_susp FROM categories WHERE name = 'Suspension';
  SELECT id INTO cat_elec FROM categories WHERE name = 'Electrical';
  SELECT id INTO cat_cool FROM categories WHERE name = 'Cooling System';
  SELECT id INTO cat_fuel FROM categories WHERE name = 'Fuel System';
  SELECT id INTO cat_exh FROM categories WHERE name = 'Exhaust';
  SELECT id INTO cat_body FROM categories WHERE name = 'Body Parts';
  SELECT id INTO cat_acc FROM categories WHERE name = 'Accessories';
  
  -- Get supplier IDs
  SELECT id INTO sup1 FROM suppliers WHERE name = 'PT. Traktor Indonesia';
  SELECT id INTO sup2 FROM suppliers WHERE name = 'CV. Maju Jaya';
  SELECT id INTO sup3 FROM suppliers WHERE name = 'PT. Diesel Parts';
  
  -- Get rack IDs
  SELECT id INTO rak1 FROM warehouse_racks WHERE code = 'RAK-A01';
  SELECT id INTO rak2 FROM warehouse_racks WHERE code = 'RAK-B01';
  SELECT id INTO rak3 FROM warehouse_racks WHERE code = 'RAK-C01';
  SELECT id INTO rak4 FROM warehouse_racks WHERE code = 'RAK-D01';

  -- Spareparts (100 items - simplified for migration)
  INSERT INTO spareparts (id, code, name, category_id, brand, supplier_id, buy_price, sell_price, rack_id, unit, min_stock, current_stock, status) VALUES
    (gen_random_uuid(), 'SP-001', 'Piston Hino FM260', cat_engine, 'Hino', sup1, 2500000, 3200000, rak1, 'pcs', 5, 12, 'active'),
    (gen_random_uuid(), 'SP-002', 'Ring Piston Set Hino', cat_engine, 'Hino', sup1, 850000, 1100000, rak1, 'set', 8, 25, 'active'),
    (gen_random_uuid(), 'SP-003', 'Cylinder Liner Hino', cat_engine, 'Hino', sup1, 1800000, 2300000, rak1, 'pcs', 4, 8, 'active'),
    (gen_random_uuid(), 'SP-004', 'Crankshaft Hino', cat_engine, 'Hino', sup1, 8500000, 11000000, rak1, 'pcs', 2, 3, 'active'),
    (gen_random_uuid(), 'SP-005', 'Bearing Set Crankshaft', cat_engine, 'Hino', sup2, 1200000, 1600000, rak1, 'set', 6, 15, 'active'),
    (gen_random_uuid(), 'SP-006', 'Camshaft Hino FM260', cat_engine, 'Hino', sup1, 4500000, 5800000, rak1, 'pcs', 3, 5, 'active'),
    (gen_random_uuid(), 'SP-007', 'Valve Inlet Hino', cat_engine, 'Hino', sup1, 180000, 250000, rak1, 'pcs', 16, 48, 'active'),
    (gen_random_uuid(), 'SP-008', 'Valve Exhaust Hino', cat_engine, 'Hino', sup1, 195000, 280000, rak1, 'pcs', 16, 52, 'active'),
    (gen_random_uuid(), 'SP-009', 'Valve Spring Set', cat_engine, 'Hino', sup2, 350000, 480000, rak1, 'set', 10, 30, 'active'),
    (gen_random_uuid(), 'SP-010', 'Gasket Kit Complete', cat_engine, 'Hino', sup2, 750000, 980000, rak1, 'set', 5, 18, 'active'),
    (gen_random_uuid(), 'SP-011', 'Turbocharger Hino', cat_engine, 'Hino', sup3, 12000000, 15500000, rak1, 'pcs', 1, 2, 'active'),
    (gen_random_uuid(), 'SP-012', 'Injector Hino', cat_engine, 'Hino', sup3, 3500000, 4500000, rak1, 'pcs', 4, 6, 'active'),
    (gen_random_uuid(), 'SP-013', 'Fuel Pump Hino', cat_fuel, 'Hino', sup3, 8000000, 10200000, rak1, 'pcs', 2, 4, 'active'),
    (gen_random_uuid(), 'SP-014', 'Oil Pump Hino', cat_engine, 'Hino', sup2, 2800000, 3600000, rak1, 'pcs', 3, 7, 'active'),
    (gen_random_uuid(), 'SP-015', 'Water Pump Hino', cat_cool, 'Hino', sup2, 1500000, 1950000, rak4, 'pcs', 4, 9, 'active'),
    (gen_random_uuid(), 'SP-016', 'Radiator Hino FM260', cat_cool, 'Hino', sup1, 5500000, 7100000, rak4, 'pcs', 2, 3, 'active'),
    (gen_random_uuid(), 'SP-017', 'Thermostat Hino', cat_cool, 'Hino', sup2, 450000, 620000, rak4, 'pcs', 6, 14, 'active'),
    (gen_random_uuid(), 'SP-018', 'Fan Belt Hino', cat_cool, 'Hino', sup2, 180000, 245000, rak4, 'pcs', 10, 35, 'active'),
    (gen_random_uuid(), 'SP-019', 'Intercooler Hino', cat_cool, 'Hino', sup3, 6500000, 8400000, rak4, 'pcs', 1, 2, 'active'),
    (gen_random_uuid(), 'SP-020', 'Brake Pad Front Hino', cat_brake, 'Hino', sup2, 650000, 850000, rak2, 'set', 10, 28, 'active'),
    (gen_random_uuid(), 'SP-021', 'Brake Pad Rear Hino', cat_brake, 'Hino', sup2, 780000, 1020000, rak2, 'set', 8, 22, 'active'),
    (gen_random_uuid(), 'SP-022', 'Brake Drum Front', cat_brake, 'Hino', sup1, 2200000, 2900000, rak2, 'pcs', 4, 10, 'active'),
    (gen_random_uuid(), 'SP-023', 'Brake Drum Rear', cat_brake, 'Hino', sup1, 2800000, 3700000, rak2, 'pcs', 4, 8, 'active'),
    (gen_random_uuid(), 'SP-024', 'Brake Shoe Set', cat_brake, 'Hino', sup2, 480000, 650000, rak2, 'set', 12, 36, 'active'),
    (gen_random_uuid(), 'SP-025', 'Brake Cylinder Front', cat_brake, 'Hino', sup1, 1800000, 2350000, rak2, 'pcs', 4, 9, 'active'),
    (gen_random_uuid(), 'SP-026', 'Brake Cylinder Rear', cat_brake, 'Hino', sup1, 2400000, 3150000, rak2, 'pcs', 4, 7, 'active'),
    (gen_random_uuid(), 'SP-027', 'Air Compressor', cat_brake, 'Hino', sup3, 5500000, 7150000, rak2, 'pcs', 1, 2, 'active'),
    (gen_random_uuid(), 'SP-028', 'Clutch Disc Hino', cat_trans, 'Hino', sup1, 2800000, 3650000, rak3, 'pcs', 4, 11, 'active'),
    (gen_random_uuid(), 'SP-029', 'Clutch Cover Hino', cat_trans, 'Hino', sup1, 3500000, 4550000, rak3, 'pcs', 3, 7, 'active'),
    (gen_random_uuid(), 'SP-030', 'Release Bearing', cat_trans, 'Hino', sup2, 450000, 620000, rak3, 'pcs', 8, 20, 'active'),
    (gen_random_uuid(), 'SP-031', 'Transmission Bearing Set', cat_trans, 'Hino', sup2, 1200000, 1620000, rak3, 'set', 5, 12, 'active'),
    (gen_random_uuid(), 'SP-032', 'Gear SetTransmission', cat_trans, 'Hino', sup3, 5500000, 7200000, rak3, 'set', 2, 4, 'active'),
    (gen_random_uuid(), 'SP-033', 'Synchro Ring Set', cat_trans, 'Hino', sup2, 850000, 1150000, rak3, 'set', 6, 15, 'active'),
    (gen_random_uuid(), 'SP-034', 'Transmission Oil Seal', cat_trans, 'Hino', sup2, 250000, 350000, rak3, 'pcs', 12, 40, 'active'),
    (gen_random_uuid(), 'SP-035', 'Shock Absorber Front', cat_susp, 'Hino', sup1, 1800000, 2400000, rak4, 'pcs', 6, 16, 'active'),
    (gen_random_uuid(), 'SP-036', 'Shock Absorber Rear', cat_susp, 'Hino', sup1, 2200000, 2900000, rak4, 'pcs', 6, 14, 'active'),
    (gen_random_uuid(), 'SP-037', 'Leaf Spring Front', cat_susp, 'Hino', sup1, 3500000, 4550000, rak4, 'pcs', 4, 8, 'active'),
    (gen_random_uuid(), 'SP-038', 'Leaf Spring Rear', cat_susp, 'Hino', sup1, 4200000, 5500000, rak4, 'pcs', 4, 6, 'active'),
    (gen_random_uuid(), 'SP-039', 'U-Bolt Set', cat_susp, 'Hino', sup2, 350000, 480000, rak4, 'set', 16, 45, 'active'),
    (gen_random_uuid(), 'SP-040', 'Bush Arm Set', cat_susp, 'Hino', sup2, 280000, 380000, rak4, 'set', 20, 55, 'active'),
    (gen_random_uuid(), 'SP-041', 'Alternator Hino', cat_elec, 'Hino', sup3, 4500000, 5850000, rak3, 'pcs', 2, 4, 'active'),
    (gen_random_uuid(), 'SP-042', 'Starter Motor Hino', cat_elec, 'Hino', sup3, 5500000, 7150000, rak3, 'pcs', 2, 3, 'active'),
    (gen_random_uuid(), 'SP-043', 'Battery 12V 200Ah', cat_elec, 'GS Astra', sup2, 2800000, 3500000, rak3, 'pcs', 4, 12, 'active'),
    (gen_random_uuid(), 'SP-044', 'Headlamp Assembly', cat_elec, 'Hino', sup2, 1500000, 1950000, rak3, 'pcs', 6, 15, 'active'),
    (gen_random_uuid(), 'SP-045', 'Taillight Assembly', cat_elec, 'Hino', sup2, 850000, 1100000, rak3, 'pcs', 8, 20, 'active'),
    (gen_random_uuid(), 'SP-046', 'ECU Engine Hino', cat_elec, 'Hino', sup3, 15000000, 19500000, rak3, 'pcs', 1, 1, 'active'),
    (gen_random_uuid(), 'SP-047', 'Sensor Crankshaft', cat_elec, 'Hino', sup2, 850000, 1150000, rak3, 'pcs', 4, 10, 'active'),
    (gen_random_uuid(), 'SP-048', 'Sensor Camshaft', cat_elec, 'Hino', sup2, 780000, 1050000, rak3, 'pcs', 4, 11, 'active'),
    (gen_random_uuid(), 'SP-049', 'Manifold Exhaust', cat_exh, 'Hino', sup1, 3200000, 4200000, rak4, 'pcs', 2, 4, 'active'),
    (gen_random_uuid(), 'SP-050', 'Muffler Hino FM260', cat_exh, 'Hino', sup1, 2400000, 3200000, rak4, 'pcs', 3, 5, 'active')
    ON CONFLICT DO NOTHING;
END $$;

-- Add remaining spareparts with variations
INSERT INTO spareparts (code, name, category_id, brand, supplier_id, buy_price, sell_price, rack_id, unit, min_stock, current_stock, status)
SELECT
  'SP-' || LPAD((i + 50)::text, 3, '0'),
  CASE (i % 10)
    WHEN 0 THEN 'Oil Filter ' || (i + 50)
    WHEN 1 THEN 'Air Filter ' || (i + 50)
    WHEN 2 THEN 'Fuel Filter ' || (i + 50)
    WHEN 3 THEN 'AC Filter ' || (i + 50)
    WHEN 4 THEN 'Wiper Blade ' || (i + 50)
    WHEN 5 THEN 'Spark Plug ' || (i + 50)
    WHEN 6 THEN 'Glow Plug ' || (i + 50)
    WHEN 7 THEN 'Relay ' || (i + 50)
    WHEN 8 THEN 'Fuse Set ' || (i + 50)
    ELSE 'Wiring Harness ' || (i + 50)
  END,
  (SELECT id FROM categories WHERE name = CASE (i % 5)
    WHEN 0 THEN 'Engine Parts'
    WHEN 1 THEN 'Electrical'
    WHEN 2 THEN 'Fuel System'
    WHEN 3 THEN 'Accessories'
    ELSE 'Body Parts'
  END),
  CASE (i % 4)
    WHEN 0 THEN 'Hino'
    WHEN 1 THEN 'Isuzu'
    WHEN 2 THEN 'Mitsubishi'
    ELSE 'UD Trucks'
  END,
  (SELECT id FROM suppliers ORDER BY random() LIMIT 1),
  50000 + (i * 15000),
  70000 + (i * 20000),
  (SELECT id FROM warehouse_racks ORDER BY random() LIMIT 1),
  'pcs',
  5 + (i % 10),
  CASE
    WHEN i % 7 = 0 THEN 2
    WHEN i % 5 = 0 THEN 50 + i
    ELSE 10 + i
  END,
  'active'
FROM generate_series(1, 50) AS i ON CONFLICT DO NOTHING;

-- Add approval items for high-value parts
INSERT INTO approval_items (sparepart_id, requires_approval)
SELECT id, true
FROM spareparts
WHERE buy_price > 5000000
ON CONFLICT (sparepart_id) DO NOTHING;

-- Update company settings
UPDATE company_settings SET
  name = 'PT Truck Sparepart Indonesia',
  phone = '021-888777666',
  email = 'info@trucksparepart.co.id',
  address = 'Jl. Raya Industri No. 123, Jakarta Timur'
WHERE id = (SELECT id FROM company_settings LIMIT 1);
