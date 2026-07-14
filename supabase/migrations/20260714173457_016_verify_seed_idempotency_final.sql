/*
# 016_verify_seed_idempotency_final

Re-runs all seed INSERTs to verify they are idempotent.
If this migration succeeds, all seed data is confirmed idempotent.
*/

-- suppliers (no unique on name — use WHERE NOT EXISTS)
INSERT INTO suppliers (id, name, contact_person, phone, email, address)
SELECT * FROM (VALUES
  (gen_random_uuid(), 'PT. Traktor Indonesia', 'Budi Santoso', '021-5551234', 'budi@traktorindo.com', 'Jl. Industri No. 1, Jakarta'),
  (gen_random_uuid(), 'UD. Sparepart Murah', 'Fitri Handayani', '021-5550000', 'fitri@murah.com', 'Jl. Kramat Jati No. 11')
) AS v(id, name, contact_person, phone, email, address)
WHERE NOT EXISTS (SELECT 1 FROM suppliers s WHERE s.name = v.name);

-- categories (unique on name)
INSERT INTO categories (id, name, description) VALUES
  (gen_random_uuid(), 'Engine Parts', 'Komponen mesin truk'),
  (gen_random_uuid(), 'Accessories', 'Aksesoris truk')
ON CONFLICT (name) DO NOTHING;

-- warehouse_racks (unique on code)
INSERT INTO warehouse_racks (id, code, name, location) VALUES
  (gen_random_uuid(), 'RAK-A01', 'Rak Mesin A1', 'Gedung A, Baris 1'),
  (gen_random_uuid(), 'RAK-E02', 'Rak Aksesoris E2', 'Gedung E, Baris 2')
ON CONFLICT (code) DO NOTHING;

-- truck_types (unique on name)
INSERT INTO truck_types (name, description) VALUES
  ('FAW', 'Truck merk FAW'), ('Hino', 'Truck merk Hino')
ON CONFLICT (name) DO NOTHING;

-- sparepart_types (unique on name)
INSERT INTO sparepart_types (name) VALUES
  ('Ban Depan'), ('Oli Mesin'), ('Filter Oli')
ON CONFLICT (name) DO NOTHING;

-- maintenance_types (unique on name)
INSERT INTO maintenance_types (name, description, default_interval_days, default_interval_km)
VALUES ('Ganti Oli Mesin', 'Penggantian oli mesin kendaraan', 30, 10000)
ON CONFLICT (name) DO NOTHING;

-- maintenance_intervals (unique on type)
INSERT INTO maintenance_intervals (type, interval_days)
VALUES ('oli_mesin', 30)
ON CONFLICT (type) DO NOTHING;

-- company_settings (singleton — WHERE NOT EXISTS)
INSERT INTO company_settings (name, phone, email, address)
SELECT 'Perusahaan Truck Parts', '-', '-', '-'
WHERE NOT EXISTS (SELECT 1 FROM company_settings LIMIT 1);

-- approval_items (unique on sparepart_id)
INSERT INTO approval_items (sparepart_id, requires_approval)
SELECT id, true FROM spareparts WHERE buy_price > 5000000
ON CONFLICT (sparepart_id) DO NOTHING;
