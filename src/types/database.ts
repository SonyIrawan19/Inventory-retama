export type UserRole = 'owner' | 'admin' | 'employee';
export type UserStatus = 'active' | 'inactive';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';
export type NotificationType = 'login' | 'stock_in' | 'stock_out' | 'approval_new' | 'approval_approved' | 'approval_rejected' | 'low_stock' | 'suspicious';
export type SeverityLevel = 'low' | 'medium' | 'high';

export interface UserProfile {
  id: string;
  full_name: string;
  username: string | null;
  email: string | null;
  phone: string | null;
  position: string | null;
  role: UserRole;
  status: UserStatus;
  last_activity: string;
  last_login: string | null;
  created_at: string;
  updated_at: string;
}

export interface CompanySettings {
  id: string;
  name: string;
  logo_url: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  created_at: string;
  updated_at: string;
}

export interface Supplier {
  id: string;
  name: string;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  created_at: string;
  updated_at: string;
}

export interface WarehouseRack {
  id: string;
  code: string;
  name: string;
  location: string | null;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface Sparepart {
  id: string;
  code: string;
  name: string;
  category_id: string | null;
  brand: string | null;
  supplier_id: string | null;
  buy_price: number;
  sell_price: number;
  rack_id: string | null;
  unit: string;
  min_stock: number;
  current_stock: number;
  status: string;
  image_url: string | null;
  ban_size: string | null;
  ban_type: string | null;
  oli_sae: string | null;
  oli_volume: string | null;
  filter_part_number: string | null;
  dot_code: string | null;
  lifespan_months: number | null;
  lifespan_km: number | null;
  truck_type_id: string | null;
  sparepart_type_id: string | null;
  created_at: string;
  updated_at: string;
  category?: Category;
  supplier?: Supplier;
  rack?: WarehouseRack;
  truck_type?: TruckType;
  sparepart_type?: SparepartType;
}

export interface StockIn {
  id: string;
  date: string;
  supplier_id: string | null;
  sparepart_id: string;
  quantity: number;
  buy_price: number;
  invoice_number: string | null;
  notes: string | null;
  invoice_image_url: string | null;
  receipt_image_url: string | null;
  vehicle_id: string | null;
  driver_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  sparepart?: Sparepart;
  supplier?: Supplier;
  created_by_user?: UserProfile;
  vehicle?: Vehicle;
  driver?: Driver;
}

export interface StockOut {
  id: string;
  date: string;
  sparepart_id: string;
  quantity: number;
  requester_id: string | null;
  destination: string | null;
  purpose: string | null;
  notes: string | null;
  vehicle_id: string | null;
  driver_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  sparepart?: Sparepart;
  requester?: UserProfile;
  created_by_user?: UserProfile;
  vehicle?: Vehicle;
  driver?: Driver;
}

export interface Approval {
  id: string;
  stock_out_id: string | null;
  sparepart_id: string;
  quantity: number;
  requester_id: string;
  status: ApprovalStatus;
  verified_by: string | null;
  verified_at: string | null;
  approved_by: string | null;
  approved_at: string | null;
  rejected_by: string | null;
  rejected_at: string | null;
  rejection_reason: string | null;
  purpose: string | null;
  destination: string | null;
  created_at: string;
  updated_at: string;
  sparepart?: Sparepart;
  requester?: UserProfile;
  verified_by_user?: UserProfile;
  approved_by_user?: UserProfile;
  rejected_by_user?: UserProfile;
}

export interface ApprovalItem {
  id: string;
  sparepart_id: string;
  requires_approval: boolean;
  created_at: string;
  sparepart?: Sparepart;
}

export interface StockOpname {
  id: string;
  date: string;
  sparepart_id: string;
  system_stock: number;
  physical_stock: number;
  difference: number;
  difference_percentage: number | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  sparepart?: Sparepart;
  created_by_user?: UserProfile;
}

export interface AuditLog {
  id: string;
  user_id: string | null;
  role: UserRole | null;
  action: string;
  table_name: string;
  record_id: string | null;
  description: string | null;
  data_before: Record<string, unknown> | null;
  data_after: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string;
  user?: UserProfile;
}

export interface LoginHistory {
  id: string;
  user_id: string;
  login_at: string;
  logout_at: string | null;
  duration: string | null;
  ip_address: string | null;
  device_info: string | null;
  session_id: string | null;
  user?: UserProfile;
}

export interface Notification {
  id: string;
  user_id: string | null;
  type: NotificationType;
  title: string;
  message: string | null;
  is_read: boolean;
  related_id: string | null;
  related_table: string | null;
  created_at: string;
}

export interface SuspiciousActivity {
  id: string;
  user_id: string | null;
  activity_type: string;
  description: string;
  severity: SeverityLevel;
  related_table: string | null;
  related_id: string | null;
  is_resolved: boolean;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
  user?: UserProfile;
}

export interface UserSession {
  id: string;
  user_id: string;
  session_id: string;
  login_at: string;
  last_activity: string;
  is_online: boolean;
  device_info: string | null;
  user?: UserProfile;
}

// Dashboard Stats
export interface DashboardStats {
  total_spareparts: number;
  total_suppliers: number;
  total_users: number;
  total_stock: number;
  inventory_value: number;
  users_online: number;
  stock_in_today: number;
  stock_out_today: number;
  pending_approvals: number;
  low_stock_count: number;
  suspicious_activities: number;
  stock_opname_variance: number;
}

// ============================================================
// Fleet, Maintenance, Reminder & Expenses Modules
// ============================================================

export interface TruckType {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface SparepartType {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface Driver {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface Vehicle {
  id: string;
  police_number: string;
  truck_type_id: string | null;
  truck_brand: string | null;
  year: number | null;
  driver_id: string | null;
  status: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
  truck_type?: TruckType;
  driver?: Driver;
}

export type MaintenanceType = 'oli_mesin' | 'oli_gardan' | 'oli_persneleng' | 'filter' | 'kampas_rem' | 'kampas_kopling' | 'ban' | 'aki' | 'v_belt' | 'bearing' | 'lampu' | 'shockbreaker' | 'radiator' | 'water_pump' | 'selang' | 'sparepart_lainnya';

export type MaintenanceStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled';

export interface MaintenanceRecord {
  id: string;
  invoice_number: string;
  vehicle_id: string;
  driver_id: string | null;
  truck_type_id: string | null;
  type: MaintenanceType;
  maintenance_type_id: string | null;
  maintenance_date: string;
  kilometer: number | null;
  technician: string | null;
  cost: number | null;
  status: MaintenanceStatus;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  vehicle?: Vehicle;
  driver?: Driver;
  truck_type?: TruckType;
  maintenance_type?: MaintenanceTypeRow;
  created_by_user?: UserProfile;
  items?: MaintenanceItem[];
}

export interface MaintenanceTypeRow {
  id: string;
  name: string;
  description: string | null;
  default_interval_days: number | null;
  default_interval_km: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface MaintenanceItem {
  id: string;
  maintenance_record_id: string;
  sparepart_id: string;
  quantity: number;
  replacement_type: string | null;
  created_at: string;
  sparepart?: Sparepart;
}

export interface MaintenanceInterval {
  id: string;
  type: MaintenanceType;
  interval_days: number;
  updated_at: string;
}

export interface ExpenseTruck {
  id: string;
  invoice_number: string;
  date: string;
  vehicle_id: string | null;
  driver_id: string | null;
  truck_type_id: string | null;
  expense_type: string;
  amount: number;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  vehicle?: Vehicle;
  driver?: Driver;
  truck_type?: TruckType;
  created_by_user?: UserProfile;
}

export interface ExpenseOperational {
  id: string;
  invoice_number: string;
  date: string;
  category: string;
  amount: number;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  created_by_user?: UserProfile;
}

export interface SparepartUsageHistory {
  id: string;
  vehicle_id: string;
  driver_id: string | null;
  sparepart_id: string;
  quantity: number;
  usage_date: string;
  kilometer: number | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  vehicle?: Vehicle;
  driver?: Driver;
  sparepart?: Sparepart;
  created_by_user?: UserProfile;
}

export interface SparepartReplacementHistory {
  id: string;
  vehicle_id: string;
  old_sparepart_id: string | null;
  new_sparepart_id: string;
  replacement_date: string;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  vehicle?: Vehicle;
  old_sparepart?: Sparepart;
  new_sparepart?: Sparepart;
  created_by_user?: UserProfile;
}

export type ServiceScheduleStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled';

export interface ServiceSchedule {
  id: string;
  vehicle_id: string;
  next_service_date: string;
  service_type: string;
  status: ServiceScheduleStatus;
  reminder: boolean;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  vehicle?: Vehicle;
  created_by_user?: UserProfile;
}

// Computed reminder for a vehicle + maintenance type
export interface MaintenanceReminder {
  vehicle_id: string;
  police_number: string;
  driver_name: string | null;
  truck_type_name: string | null;
  type: MaintenanceType;
  last_maintenance_date: string | null;
  next_due_date: string | null;
  interval_days: number;
  status: 'overdue' | 'due' | 'upcoming' | 'never';
  days_remaining: number | null;
}
