/*
# Seed default master data untuk modul Fleet & Maintenance
Mengisi truck_types, sparepart_types dengan contoh dari spec.
Tidak menghapus data lama. Idempotent.
*/

INSERT INTO truck_types (name, description) VALUES
  ('FAW', 'Truck merk FAW'),
  ('Nissan', 'Truck merk Nissan'),
  ('Volvo', 'Truck merk Volvo'),
  ('Foton', 'Truck merk Foton'),
  ('Hino', 'Truck merk Hino'),
  ('Isuzu', 'Truck merk Isuzu'),
  ('Mitsubishi', 'Truck merk Mitsubishi'),
  ('UD Trucks', 'Truck merk UD Trucks')
ON CONFLICT (name) DO NOTHING;

INSERT INTO sparepart_types (name, description) VALUES
  ('Mesin', 'Komponen mesin'),
  ('Gardan', 'Komponen gardan'),
  ('Persneleng', 'Komponen persneleng'),
  ('Rem', 'Sistem rem'),
  ('Filter', 'Filter (oli, udara, bahan bakar)'),
  ('Kelistrikan', 'Sistem kelistrikan'),
  ('Suspensi', 'Sistem suspensi'),
  ('Body', 'Komponen bodi')
ON CONFLICT (name) DO NOTHING;
