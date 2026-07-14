/*
# Sistem Inventory Sparepart Truk - Initial Schema

## Overview
Sistem manajemen inventory sparepart truk dengan monitoring aktivitas karyawan.
Mencakup: manajemen user, supplier, sparepart, transaksi stok, approval, audit trail,
dan deteksi aktivitas mencurigakan.

## Tables Created

### 1. user_profiles
- Ekstensi dari auth.users untuk data tambahan user
- id (uuid, FK ke auth.users)
- full_name (text)
- phone (text)
- position (text)
- role (text: 'owner', 'admin', 'employee')
- status (text: 'active', 'inactive')
- last_activity (timestamptz)

### 2. company_settings
- Pengaturan perusahaan
- name, logo_url, phone, email, address

### 3. suppliers
- Data supplier
- name, contact_person, phone, email, address

### 4. warehouse_racks
- Lokasi rak gudang
- code, name, location

### 5. categories
- Kategori sparepart
- name, description

### 6. spareparts
- Master data sparepart
- code, name, category_id, brand, supplier_id
- buy_price, sell_price, rack_id, unit
- min_stock, current_stock, status

### 7. stock_in
- Transaksi barang masuk
- date, supplier_id, sparepart_id, quantity
- buy_price, invoice_number, notes
- invoice_image_url, receipt_image_url

### 8. stock_out
- Transaksi barang keluar
- date, sparepart_id, quantity, requester_id
- destination, purpose, notes

### 9. approvals
- Sistem approval untuk barang keluar tertentu
- stock_out_id, status ('pending', 'approved', 'rejected')
- verified_by, verified_at, approved_by, approved_at
- rejection_reason

### 10. approval_items
- Item sparepart yang memerlukan approval
- sparepart_id, requires_approval (boolean)

### 11. stock_opname
- Stok opname records
- date, sparepart_id, system_stock, physical_stock
- difference, difference_percentage, notes

### 12. audit_logs
- Audit trail seluruh aktivitas
- user_id, role, action, table_name
- description, data_before, data_after
- ip_address

### 13. login_history
- Riwayat login user
- user_id, login_at, logout_at, duration
- ip_address, device_info

### 14. notifications
- Notifikasi realtime
- user_id, type, title, message
- is_read, related_id, related_table

### 15. suspicious_activities
- Aktivitas mencurigakan
- user_id, activity_type, description
- severity ('low', 'medium', 'high')
- related_table, related_id, is_resolved

### 16. user_sessions
- Tracking sesi user untuk user online
- user_id, session_id, login_at
- last_activity, is_online

## Security
- RLS diaktifkan pada seluruh tabel
- Kebijakan berbasis role (owner, admin, employee)
- Foreign keys dengan referential integrity
- Indexes untuk performa query

## Notes
1. Role 'owner' memiliki akses penuh ke seluruh tabel
2. Role 'admin' dapat mengelola gudang dan transaksi
3. Role 'employee' hanya dapat melihat dan mengajukan request
4. Audit log tidak bisa dihapus kecuali oleh owner
*/

-- Enable UUID extension if not exists
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create ENUM types
CREATE TYPE user_role AS ENUM ('owner', 'admin', 'employee');
CREATE TYPE user_status AS ENUM ('active', 'inactive');
CREATE TYPE approval_status AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE notification_type AS ENUM ('login', 'stock_in', 'stock_out', 'approval_new', 'approval_approved', 'approval_rejected', 'low_stock', 'suspicious');
CREATE TYPE severity_level AS ENUM ('low', 'medium', 'high');

-- 1. User Profiles Table
CREATE TABLE IF NOT EXISTS user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  username TEXT UNIQUE,
  phone TEXT,
  position TEXT,
  role user_role NOT NULL DEFAULT 'employee',
  status user_status NOT NULL DEFAULT 'active',
  last_activity TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Company Settings Table
CREATE TABLE IF NOT EXISTS company_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL DEFAULT 'PT Perusahaan',
  logo_url TEXT,
  phone TEXT,
  email TEXT,
  address TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default company settings (idempotent — only inserts if table is empty)
INSERT INTO company_settings (name, phone, email, address)
SELECT 'Perusahaan Truck Parts', '-', '-', '-'
WHERE NOT EXISTS (SELECT 1 FROM company_settings LIMIT 1);

-- 3. Suppliers Table
CREATE TABLE IF NOT EXISTS suppliers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  contact_person TEXT,
  phone TEXT,
  email TEXT,
  address TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Warehouse Racks Table
CREATE TABLE IF NOT EXISTS warehouse_racks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  location TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Categories Table
CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Spareparts Table
CREATE TABLE IF NOT EXISTS spareparts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  brand TEXT,
  supplier_id UUID REFERENCES suppliers(id) ON DELETE SET NULL,
  buy_price DECIMAL(15,2) NOT NULL DEFAULT 0,
  sell_price DECIMAL(15,2) NOT NULL DEFAULT 0,
  rack_id UUID REFERENCES warehouse_racks(id) ON DELETE SET NULL,
  unit TEXT NOT NULL DEFAULT 'pcs',
  min_stock INTEGER NOT NULL DEFAULT 5,
  current_stock INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  image_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Stock In Table
CREATE TABLE IF NOT EXISTS stock_in (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  supplier_id UUID REFERENCES suppliers(id) ON DELETE SET NULL,
  sparepart_id UUID NOT NULL REFERENCES spareparts(id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL,
  buy_price DECIMAL(15,2) NOT NULL,
  invoice_number TEXT,
  notes TEXT,
  invoice_image_url TEXT,
  receipt_image_url TEXT,
  created_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Stock Out Table
CREATE TABLE IF NOT EXISTS stock_out (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  sparepart_id UUID NOT NULL REFERENCES spareparts(id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL,
  requester_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  destination TEXT,
  purpose TEXT,
  notes TEXT,
  created_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. Approvals Table
CREATE TABLE IF NOT EXISTS approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stock_out_id UUID REFERENCES stock_out(id) ON DELETE CASCADE,
  sparepart_id UUID NOT NULL REFERENCES spareparts(id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL,
  requester_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,
  status approval_status NOT NULL DEFAULT 'pending',
  verified_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  approved_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  rejection_reason TEXT,
  purpose TEXT,
  destination TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. Approval Items Table (spareparts yang wajib approval)
CREATE TABLE IF NOT EXISTS approval_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sparepart_id UUID UNIQUE NOT NULL REFERENCES spareparts(id) ON DELETE CASCADE,
  requires_approval BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. Stock Opname Table
CREATE TABLE IF NOT EXISTS stock_opname (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  sparepart_id UUID NOT NULL REFERENCES spareparts(id) ON DELETE RESTRICT,
  system_stock INTEGER NOT NULL,
  physical_stock INTEGER NOT NULL,
  difference INTEGER NOT NULL,
  difference_percentage DECIMAL(5,2),
  notes TEXT,
  created_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. Audit Logs Table
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  role user_role,
  action TEXT NOT NULL,
  table_name TEXT NOT NULL,
  record_id UUID,
  description TEXT,
  data_before JSONB,
  data_after JSONB,
  ip_address TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 13. Login History Table
CREATE TABLE IF NOT EXISTS login_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  login_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  logout_at TIMESTAMPTZ,
  duration INTERVAL,
  ip_address TEXT,
  device_info TEXT,
  session_id TEXT
);

-- 14. Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES user_profiles(id) ON DELETE CASCADE,
  type notification_type NOT NULL,
  title TEXT NOT NULL,
  message TEXT,
  is_read BOOLEAN NOT NULL DEFAULT false,
  related_id UUID,
  related_table TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 15. Suspicious Activities Table
CREATE TABLE IF NOT EXISTS suspicious_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  activity_type TEXT NOT NULL,
  description TEXT NOT NULL,
  severity severity_level NOT NULL DEFAULT 'medium',
  related_table TEXT,
  related_id UUID,
  is_resolved BOOLEAN NOT NULL DEFAULT false,
  resolved_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 16. User Sessions Table (for tracking online users)
CREATE TABLE IF NOT EXISTS user_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  session_id TEXT NOT NULL,
  login_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_activity TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_online BOOLEAN NOT NULL DEFAULT true,
  device_info TEXT
);

-- Create Indexes for Performance
CREATE INDEX IF NOT EXISTS idx_spareparts_code ON spareparts(code);
CREATE INDEX IF NOT EXISTS idx_spareparts_name ON spareparts(name);
CREATE INDEX IF NOT EXISTS idx_spareparts_category ON spareparts(category_id);
CREATE INDEX IF NOT EXISTS idx_spareparts_supplier ON spareparts(supplier_id);
CREATE INDEX IF NOT EXISTS idx_stock_in_date ON stock_in(date);
CREATE INDEX IF NOT EXISTS idx_stock_in_sparepart ON stock_in(sparepart_id);
CREATE INDEX IF NOT EXISTS idx_stock_out_date ON stock_out(date);
CREATE INDEX IF NOT EXISTS idx_stock_out_sparepart ON stock_out(sparepart_id);
CREATE INDEX IF NOT EXISTS idx_approvals_status ON approvals(status);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_login_history_user ON login_history(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_suspicious_resolved ON suspicious_activities(is_resolved);
CREATE INDEX IF NOT EXISTS idx_user_sessions_online ON user_sessions(is_online);

-- Enable RLS on all tables
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE warehouse_racks ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE spareparts ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_in ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_out ENABLE ROW LEVEL SECURITY;
ALTER TABLE approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE approval_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_opname ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE login_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE suspicious_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_sessions ENABLE ROW LEVEL SECURITY;

-- Helper function to check user role
CREATE OR REPLACE FUNCTION get_user_role(user_id UUID)
RETURNS user_role AS $$
BEGIN
  RETURN (SELECT role FROM user_profiles WHERE id = user_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Helper function to check if current user is owner
CREATE OR REPLACE FUNCTION is_owner()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN (SELECT role = 'owner' FROM user_profiles WHERE id = auth.uid());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Helper function to check if current user is admin or owner
CREATE OR REPLACE FUNCTION is_admin_or_owner()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN (SELECT role IN ('owner', 'admin') FROM user_profiles WHERE id = auth.uid());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ============================================
-- RLS Policies for user_profiles
-- ============================================
-- Owner: full access
-- Admin: read all, update own
-- Employee: read own, update own

DROP POLICY IF EXISTS "owner_full_access_profiles" ON user_profiles;
CREATE POLICY "owner_full_access_profiles" ON user_profiles
  FOR ALL TO authenticated
  USING (is_owner())
  WITH CHECK (is_owner());

DROP POLICY IF EXISTS "admin_read_profiles" ON user_profiles;
CREATE POLICY "admin_read_profiles" ON user_profiles
  FOR SELECT TO authenticated
  USING (is_admin_or_owner());

DROP POLICY IF EXISTS "user_read_own_profile" ON user_profiles;
CREATE POLICY "user_read_own_profile" ON user_profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "user_update_own_profile" ON user_profiles;
CREATE POLICY "user_update_own_profile" ON user_profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- ============================================
-- RLS Policies for company_settings
-- ============================================
-- All authenticated users can read
-- Only owner can modify

DROP POLICY IF EXISTS "all_read_company" ON company_settings;
CREATE POLICY "all_read_company" ON company_settings
  FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "owner_modify_company" ON company_settings;
CREATE POLICY "owner_modify_company" ON company_settings
  FOR ALL TO authenticated
  USING (is_owner())
  WITH CHECK (is_owner());

-- ============================================
-- RLS Policies for suppliers
-- ============================================
-- Owner: full access
-- Admin: full access
-- Employee: read only

DROP POLICY IF EXISTS "owner_admin_suppliers" ON suppliers;
CREATE POLICY "owner_admin_suppliers" ON suppliers
  FOR ALL TO authenticated
  USING (is_admin_or_owner())
  WITH CHECK (is_admin_or_owner());

DROP POLICY IF EXISTS "employee_read_suppliers" ON suppliers;
CREATE POLICY "employee_read_suppliers" ON suppliers
  FOR SELECT TO authenticated
  USING (true);

-- ============================================
-- RLS Policies for warehouse_racks
-- ============================================
-- Owner: full access
-- Admin: full access
-- Employee: read only

DROP POLICY IF EXISTS "owner_admin_racks" ON warehouse_racks;
CREATE POLICY "owner_admin_racks" ON warehouse_racks
  FOR ALL TO authenticated
  USING (is_admin_or_owner())
  WITH CHECK (is_admin_or_owner());

DROP POLICY IF EXISTS "employee_read_racks" ON warehouse_racks;
CREATE POLICY "employee_read_racks" ON warehouse_racks
  FOR SELECT TO authenticated
  USING (true);

-- ============================================
-- RLS Policies for categories
-- ============================================
-- Owner: full access
-- Admin: full access
-- Employee: read only

DROP POLICY IF EXISTS "owner_admin_categories" ON categories;
CREATE POLICY "owner_admin_categories" ON categories
  FOR ALL TO authenticated
  USING (is_admin_or_owner())
  WITH CHECK (is_admin_or_owner());

DROP POLICY IF EXISTS "employee_read_categories" ON categories;
CREATE POLICY "employee_read_categories" ON categories
  FOR SELECT TO authenticated
  USING (true);

-- ============================================
-- RLS Policies for spareparts
-- ============================================
-- Owner: full access
-- Admin: full access
-- Employee: read only

DROP POLICY IF EXISTS "owner_admin_spareparts" ON spareparts;
CREATE POLICY "owner_admin_spareparts" ON spareparts
  FOR ALL TO authenticated
  USING (is_admin_or_owner())
  WITH CHECK (is_admin_or_owner());

DROP POLICY IF EXISTS "employee_read_spareparts" ON spareparts;
CREATE POLICY "employee_read_spareparts" ON spareparts
  FOR SELECT TO authenticated
  USING (true);

-- ============================================
-- RLS Policies for stock_in
-- ============================================
-- Owner: full access
-- Admin: full access
-- Employee: read only

DROP POLICY IF EXISTS "owner_admin_stock_in" ON stock_in;
CREATE POLICY "owner_admin_stock_in" ON stock_in
  FOR ALL TO authenticated
  USING (is_admin_or_owner())
  WITH CHECK (is_admin_or_owner());

DROP POLICY IF EXISTS "employee_read_stock_in" ON stock_in;
CREATE POLICY "employee_read_stock_in" ON stock_in
  FOR SELECT TO authenticated
  USING (true);

-- ============================================
-- RLS Policies for stock_out
-- ============================================
-- Owner: full access
-- Admin: full access
-- Employee: read own records only

DROP POLICY IF EXISTS "owner_admin_stock_out" ON stock_out;
CREATE POLICY "owner_admin_stock_out" ON stock_out
  FOR ALL TO authenticated
  USING (is_admin_or_owner())
  WITH CHECK (is_admin_or_owner());

DROP POLICY IF EXISTS "employee_read_own_stock_out" ON stock_out;
CREATE POLICY "employee_read_own_stock_out" ON stock_out
  FOR SELECT TO authenticated
  USING (auth.uid() = requester_id OR auth.uid() = created_by);

-- ============================================
-- RLS Policies for approvals
-- ============================================
-- Owner: full access
-- Admin: read all, verify
-- Employee: read own, create request

DROP POLICY IF EXISTS "owner_full_approvals" ON approvals;
CREATE POLICY "owner_full_approvals" ON approvals
  FOR ALL TO authenticated
  USING (is_owner())
  WITH CHECK (is_owner());

DROP POLICY IF EXISTS "admin_manage_approvals" ON approvals;
CREATE POLICY "admin_manage_approvals" ON approvals
  FOR ALL TO authenticated
  USING (is_admin_or_owner())
  WITH CHECK (is_admin_or_owner());

DROP POLICY IF EXISTS "employee_read_own_approvals" ON approvals;
CREATE POLICY "employee_read_own_approvals" ON approvals
  FOR SELECT TO authenticated
  USING (auth.uid() = requester_id);

DROP POLICY IF EXISTS "employee_insert_approvals" ON approvals;
CREATE POLICY "employee_insert_approvals" ON approvals
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = requester_id);

-- ============================================
-- RLS Policies for approval_items
-- ============================================
-- All authenticated can read (to check if item needs approval)

DROP POLICY IF EXISTS "all_read_approval_items" ON approval_items;
CREATE POLICY "all_read_approval_items" ON approval_items
  FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "owner_admin_approval_items" ON approval_items;
CREATE POLICY "owner_admin_approval_items" ON approval_items
  FOR ALL TO authenticated
  USING (is_admin_or_owner())
  WITH CHECK (is_admin_or_owner());

-- ============================================
-- RLS Policies for stock_opname
-- ============================================
-- Owner: full access
-- Admin: full access
-- Employee: read own records

DROP POLICY IF EXISTS "owner_admin_stock_opname" ON stock_opname;
CREATE POLICY "owner_admin_stock_opname" ON stock_opname
  FOR ALL TO authenticated
  USING (is_admin_or_owner())
  WITH CHECK (is_admin_or_owner());

DROP POLICY IF EXISTS "employee_read_own_opname" ON stock_opname;
CREATE POLICY "employee_read_own_opname" ON stock_opname
  FOR SELECT TO authenticated
  USING (auth.uid() = created_by);

-- ============================================
-- RLS Policies for audit_logs
-- ============================================
-- Owner: full access (can delete)
-- Admin: read only
-- Employee: no access

DROP POLICY IF EXISTS "owner_full_audit_logs" ON audit_logs;
CREATE POLICY "owner_full_audit_logs" ON audit_logs
  FOR ALL TO authenticated
  USING (is_owner())
  WITH CHECK (is_owner());

DROP POLICY IF EXISTS "admin_read_audit_logs" ON audit_logs;
CREATE POLICY "admin_read_audit_logs" ON audit_logs
  FOR SELECT TO authenticated
  USING (is_admin_or_owner());

-- Allow insert for all authenticated (for logging)
DROP POLICY IF EXISTS "authenticated_insert_audit_logs" ON audit_logs;
CREATE POLICY "authenticated_insert_audit_logs" ON audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (true);

-- ============================================
-- RLS Policies for login_history
-- ============================================
-- Owner: full access
-- Admin: read all
-- Employee: read own

DROP POLICY IF EXISTS "owner_full_login_history" ON login_history;
CREATE POLICY "owner_full_login_history" ON login_history
  FOR ALL TO authenticated
  USING (is_owner())
  WITH CHECK (is_owner());

DROP POLICY IF EXISTS "admin_read_login_history" ON login_history;
CREATE POLICY "admin_read_login_history" ON login_history
  FOR SELECT TO authenticated
  USING (is_admin_or_owner());

DROP POLICY IF EXISTS "user_read_own_login" ON login_history;
CREATE POLICY "user_read_own_login" ON login_history
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_insert_login" ON login_history;
CREATE POLICY "user_insert_login" ON login_history
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_update_login" ON login_history;
CREATE POLICY "user_update_login" ON login_history
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================
-- RLS Policies for notifications
-- ============================================
-- All users can manage their own notifications

DROP POLICY IF EXISTS "user_own_notifications" ON notifications;
CREATE POLICY "user_own_notifications" ON notifications
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================
-- RLS Policies for suspicious_activities
-- ============================================
-- Owner: full access
-- Admin: read only
-- Employee: no access

DROP POLICY IF EXISTS "owner_full_suspicious" ON suspicious_activities;
CREATE POLICY "owner_full_suspicious" ON suspicious_activities
  FOR ALL TO authenticated
  USING (is_owner())
  WITH CHECK (is_owner());

DROP POLICY IF EXISTS "admin_read_suspicious" ON suspicious_activities;
CREATE POLICY "admin_read_suspicious" ON suspicious_activities
  FOR SELECT TO authenticated
  USING (is_admin_or_owner());

-- Allow insert for all authenticated (for detection)
DROP POLICY IF EXISTS "authenticated_insert_suspicious" ON suspicious_activities;
CREATE POLICY "authenticated_insert_suspicious" ON suspicious_activities
  FOR INSERT TO authenticated
  WITH CHECK (true);

-- ============================================
-- RLS Policies for user_sessions
-- ============================================
-- Owner: full access
-- Admin: read all
-- Employee: read own

DROP POLICY IF EXISTS "owner_full_sessions" ON user_sessions;
CREATE POLICY "owner_full_sessions" ON user_sessions
  FOR ALL TO authenticated
  USING (is_owner())
  WITH CHECK (is_owner());

DROP POLICY IF EXISTS "admin_read_sessions" ON user_sessions;
CREATE POLICY "admin_read_sessions" ON user_sessions
  FOR SELECT TO authenticated
  USING (is_admin_or_owner());

DROP POLICY IF EXISTS "user_own_sessions" ON user_sessions;
CREATE POLICY "user_own_sessions" ON user_sessions
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Create trigger function for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply triggers for updated_at
DO $$
DECLARE
  t TEXT;
BEGIN
  FOR t IN SELECT unnest(ARRAY['user_profiles', 'company_settings', 'suppliers', 'warehouse_racks', 'categories', 'spareparts', 'stock_in', 'stock_out', 'approvals'])
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS update_%s_updated_at ON %s', t, t);
    EXECUTE format('CREATE TRIGGER update_%s_updated_at BEFORE UPDATE ON %s FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()', t, t);
  END LOOP;
END;
$$;

-- Function to update stock after stock_in
CREATE OR REPLACE FUNCTION update_stock_on_stock_in()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE spareparts
  SET current_stock = current_stock + NEW.quantity,
      updated_at = NOW()
  WHERE id = NEW.sparepart_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trigger_stock_in_update
  AFTER INSERT ON stock_in
  FOR EACH ROW EXECUTE FUNCTION update_stock_on_stock_in();

-- Function to update stock after stock_out
CREATE OR REPLACE FUNCTION update_stock_on_stock_out()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE spareparts
  SET current_stock = current_stock - NEW.quantity,
      updated_at = NOW()
  WHERE id = NEW.sparepart_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trigger_stock_out_update
  AFTER INSERT ON stock_out
  FOR EACH ROW EXECUTE FUNCTION update_stock_on_stock_out();

-- Function to log audit on stock_in insert
CREATE OR REPLACE FUNCTION log_stock_in_audit()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO audit_logs (user_id, role, action, table_name, record_id, description, data_after)
  SELECT 
    NEW.created_by,
    (SELECT role FROM user_profiles WHERE id = NEW.created_by),
    'INSERT',
    'stock_in',
    NEW.id,
    format('Barang masuk: %s pcs sparepart %s dari supplier', NEW.quantity, (SELECT name FROM spareparts WHERE id = NEW.sparepart_id)),
    to_jsonb(NEW);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trigger_stock_in_audit
  AFTER INSERT ON stock_in
  FOR EACH ROW EXECUTE FUNCTION log_stock_in_audit();

-- Function to log audit on stock_out insert
CREATE OR REPLACE FUNCTION log_stock_out_audit()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO audit_logs (user_id, role, action, table_name, record_id, description, data_after)
  SELECT 
    NEW.created_by,
    (SELECT role FROM user_profiles WHERE id = NEW.created_by),
    'INSERT',
    'stock_out',
    NEW.id,
    format('Barang keluar: %s pcs sparepart %s ke %s', NEW.quantity, (SELECT name FROM spareparts WHERE id = NEW.sparepart_id), COALESCE(NEW.destination, 'Internal')),
    to_jsonb(NEW);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trigger_stock_out_audit
  AFTER INSERT ON stock_out
  FOR EACH ROW EXECUTE FUNCTION log_stock_out_audit();

-- Function to check for suspicious activity on stock_out
CREATE OR REPLACE FUNCTION check_suspicious_stock_out()
RETURNS TRIGGER AS $$
DECLARE
  item_price DECIMAL;
  total_value DECIMAL;
  hourly_count INTEGER;
  sparepart_name TEXT;
  is_after_hours BOOLEAN;
BEGIN
  -- Get item price and name
  SELECT sell_price, name INTO item_price, sparepart_name
  FROM spareparts WHERE id = NEW.sparepart_id;
  
  total_value := item_price * NEW.quantity;
  
  -- Check if after working hours (before 8 AM or after 5 PM)
  is_after_hours := EXTRACT(HOUR FROM NOW()) < 8 OR EXTRACT(HOUR FROM NOW()) >= 17;
  
  -- Count stock_out by same user in last hour
  SELECT COUNT(*) INTO hourly_count
  FROM stock_out
  WHERE created_by = NEW.created_by
    AND created_at > NOW() - INTERVAL '1 hour';
  
  -- Large quantity alert
  IF NEW.quantity >= 10 THEN
    INSERT INTO suspicious_activities (user_id, activity_type, description, severity, related_table, related_id)
    VALUES (
      NEW.created_by,
      'LARGE_QUANTITY_OUT',
      format('Pengeluaran jumlah besar: %s pcs %s', NEW.quantity, sparepart_name),
      'medium',
      'stock_out',
      NEW.id
    );
  END IF;
  
  -- High value alert (> 10 million)
  IF total_value > 10000000 THEN
    INSERT INTO suspicious_activities (user_id, activity_type, description, severity, related_table, related_id)
    VALUES (
      NEW.created_by,
      'HIGH_VALUE_OUT',
      format('Pengeluaran nilai tinggi: Rp %s untuk %s', round(total_value), sparepart_name),
      'high',
      'stock_out',
      NEW.id
    );
  END IF;
  
  -- Frequent activity alert (> 5 transactions in 1 hour)
  IF hourly_count >= 5 THEN
    INSERT INTO suspicious_activities (user_id, activity_type, description, severity, related_table, related_id)
    VALUES (
      NEW.created_by,
      'FREQUENT_ACTIVITY',
      format('Aktivitas frequent: %s transaksi dalam 1 jam terakhir', hourly_count + 1),
      'low',
      'stock_out',
      NEW.id
    );
  END IF;
  
  -- After hours activity
  IF is_after_hours THEN
    INSERT INTO suspicious_activities (user_id, activity_type, description, severity, related_table, related_id)
    VALUES (
      NEW.created_by,
      'AFTER_HOURS',
      'Aktivitas di luar jam kerja (sebelum 08:00 atau setelah 17:00)',
      'medium',
      'stock_out',
      NEW.id
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trigger_suspicious_check
  AFTER INSERT ON stock_out
  FOR EACH ROW EXECUTE FUNCTION check_suspicious_stock_out();

-- Function to check low stock and create notification
CREATE OR REPLACE FUNCTION check_low_stock_notification()
RETURNS TRIGGER AS $$
DECLARE
  stock_level INTEGER;
  min_level INTEGER;
BEGIN
  stock_level := NEW.current_stock;
  min_level := NEW.min_stock;
  
  IF stock_level < min_level THEN
    -- Notify all admins and owner
    INSERT INTO notifications (user_id, type, title, message, related_id, related_table)
    SELECT 
      id,
      'low_stock'::notification_type,
      'Stok Menipis',
      format('Stok %s tersisa %s pcs (minimum: %s pcs)', NEW.name, stock_level, min_level),
      NEW.id,
      'spareparts'
    FROM user_profiles
    WHERE role IN ('owner', 'admin') AND status = 'active';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trigger_low_stock_check
  AFTER UPDATE ON spareparts
  FOR EACH ROW
  WHEN (OLD.current_stock > NEW.current_stock)
  EXECUTE FUNCTION check_low_stock_notification();

-- Setup Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE user_sessions;
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE suspicious_activities;
ALTER PUBLICATION supabase_realtime ADD TABLE stock_in;
ALTER PUBLICATION supabase_realtime ADD TABLE stock_out;
ALTER PUBLICATION supabase_realtime ADD TABLE approvals;