import { format } from 'date-fns';
import { id } from 'date-fns/locale';

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(date: string | Date): string {
  return format(new Date(date), 'dd MMM yyyy', { locale: id });
}

export function formatDateTime(date: string | Date): string {
  return format(new Date(date), 'dd MMM yyyy HH:mm', { locale: id });
}

export function formatTime(date: string | Date): string {
  return format(new Date(date), 'HH:mm', { locale: id });
}

export function getRoleLabel(role: string): string {
  const labels: Record<string, string> = {
    owner: 'Owner',
    admin: 'Admin Gudang',
    employee: 'Karyawan',
  };
  return labels[role] || role;
}

export function getApprovalStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    pending: 'Pending',
    approved: 'Disetujui',
    rejected: 'Ditolak',
  };
  return labels[status] || status;
}

export function getNotificationTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    login: 'Login',
    stock_in: 'Barang Masuk',
    stock_out: 'Barang Keluar',
    approval_new: 'Approval Baru',
    approval_approved: 'Approval Disetujui',
    approval_rejected: 'Approval Ditolak',
    low_stock: 'Stok Menipis',
    suspicious: 'Aktivitas Mencurigakan',
  };
  return labels[type] || type;
}

export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + '...';
}

export function classNames(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ');
}

// Role-based permission helpers
// Owner: full CRUD on everything
// Admin Gudang: CRUD on operational data, read-only on user management & system settings
// Karyawan: can input transactions (stock in/out, maintenance) but cannot edit master data
export function canEdit(role: string | undefined, resource: 'master' | 'transaction' | 'user' | 'system'): boolean {
  if (!role) return false;
  if (role === 'owner') return true;
  if (role === 'admin') return resource === 'master' || resource === 'transaction';
  if (role === 'employee') return resource === 'transaction';
  return false;
}

export function canDelete(role: string | undefined, resource: 'master' | 'transaction' | 'user' | 'system'): boolean {
  if (!role) return false;
  if (role === 'owner') return true;
  if (role === 'admin') return resource === 'master' || resource === 'transaction';
  if (role === 'employee') return false;
  return false;
}

export function canCreate(role: string | undefined, resource: 'master' | 'transaction' | 'user' | 'system'): boolean {
  if (!role) return false;
  if (role === 'owner') return true;
  if (role === 'admin') return resource === 'master' || resource === 'transaction';
  if (role === 'employee') return resource === 'transaction';
  return false;
}

export function getMaintenanceStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    pending: 'Menunggu',
    in_progress: 'Sedang Dikerjakan',
    completed: 'Selesai',
    cancelled: 'Dibatalkan',
  };
  return labels[status] || status;
}
