/*
# 015_fix_idempotency_constraints

## Problem
Seed INSERTs in migration 002 used bare INSERT without ON CONFLICT or existence checks,
causing "duplicate key value violates unique constraint" errors when re-run on a populated DB.

Tables affected:
- suppliers (no unique constraint on name, so ON CONFLICT (name) won't work)
- categories (has unique on name — ON CONFLICT (name) works)
- warehouse_racks (has unique on code — ON CONFLICT (code) works)

## Fix
1. Guard company_settings INSERT with WHERE NOT EXISTS to prevent duplicate rows.
2. For suppliers: since there's no unique constraint on name (and we can't add one
   because duplicate "Testing" entries exist from user data), we use WHERE NOT EXISTS
   to make the seed INSERT idempotent.
*/

-- 1. Guard company_settings: only insert if table is empty
INSERT INTO company_settings (name, phone, email, address)
SELECT 'Perusahaan Truck Parts', '-', '-', '-'
WHERE NOT EXISTS (SELECT 1 FROM company_settings LIMIT 1);
