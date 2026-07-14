/*
# Add Ban & Oli Sparepart Types + Dynamic Category Fields

1. New Data
- Insert 'Ban' and 'Oli' into sparepart_types table (if not exists)
- 'Sparepart Lain' is a virtual category (everything not Ban/Oli/Filter), no new type needed

2. Schema Changes
- Add columns to spareparts table for category-specific attributes:
  - ban_size (text, nullable) — e.g. "11R22.5"
  - ban_type (text, nullable) — e.g. "Tubeless", "Tubetype"
  - oli_sae (text, nullable) — e.g. "15W-40"
  - oli_volume (text, nullable) — e.g. "1L", "4L", "20L"
  - filter_part_number (text, nullable) — e.g. "WIX 51348"

3. Notes
- All new columns are nullable so existing spareparts are unaffected
- No new tables created — all data stays in spareparts + sparepart_types
- RLS already enabled on spareparts, no policy changes needed
*/

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM sparepart_types WHERE name = 'Ban') THEN
    INSERT INTO sparepart_types (name, description)
    VALUES ('Ban', 'Ban kendaraan');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM sparepart_types WHERE name = 'Oli') THEN
    INSERT INTO sparepart_types (name, description)
    VALUES ('Oli', 'Oli mesin, gardan, persneleng');
  END IF;
END $$;

ALTER TABLE spareparts ADD COLUMN IF NOT EXISTS ban_size text;
ALTER TABLE spareparts ADD COLUMN IF NOT EXISTS ban_type text;
ALTER TABLE spareparts ADD COLUMN IF NOT EXISTS oli_sae text;
ALTER TABLE spareparts ADD COLUMN IF NOT EXISTS oli_volume text;
ALTER TABLE spareparts ADD COLUMN IF NOT EXISTS filter_part_number text;
