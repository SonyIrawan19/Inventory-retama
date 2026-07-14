import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../stores/authStore';
import type { UserProfile, Supplier, WarehouseRack, Category, Sparepart, StockIn, StockOut, AuditLog, Notification, SuspiciousActivity, UserSession } from '../types/database';

// Helper: set current user id for audit triggers
function withAuditContext() {
  const user = useAuthStore.getState().user;
  if (user) {
    return supabase.rpc('set_config', { name: 'app.current_user_id', value: user.id });
  }
  return Promise.resolve();
}

async function prepAudit() {
  try {
    await withAuditContext();
  } catch {
    // ignore
  }
}

// Helper: log audit action from client
async function logAudit(action: string, tableName: string, description: string, recordId?: string) {
  try {
    await supabase.rpc('log_audit_action', {
      p_action: action,
      p_table_name: tableName,
      p_record_id: recordId || null,
      p_description: description,
      p_data_before: null,
      p_data_after: null,
    });
  } catch {
    // ignore audit errors
  }
}

// User Profile hooks
export function useUsers() {
  return useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as UserProfile[];
    },
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (user: Partial<UserProfile>) => {
      const { data, error } = await supabase
        .from('user_profiles')
        .insert(user)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...user }: Partial<UserProfile> & { id: string }) => {
      const { data, error } = await supabase
        .from('user_profiles')
        .update(user)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
}

// Supplier hooks
export function useSuppliers() {
  return useQuery({
    queryKey: ['suppliers'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('suppliers')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as Supplier[];
    },
  });
}

export function useCreateSupplier() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (supplier: Partial<Supplier>) => {
      await prepAudit();
      const { data, error } = await supabase
        .from('suppliers')
        .insert(supplier)
        .select()
        .single();
      if (error) throw error;
      await logAudit('INSERT', 'suppliers', `Tambah supplier: ${supplier.name}`, data.id);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
    },
  });
}

export function useUpdateSupplier() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...supplier }: Partial<Supplier> & { id: string }) => {
      await prepAudit();
      const { data, error } = await supabase
        .from('suppliers')
        .update(supplier)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      await logAudit('UPDATE', 'suppliers', `Edit supplier: ${supplier.name || id}`, id);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
    },
  });
}

export function useDeleteSupplier() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await prepAudit();
      const { data: existing } = await supabase.from('suppliers').select('name').eq('id', id).single();
      const { error } = await supabase.from('suppliers').delete().eq('id', id);
      if (error) throw error;
      await logAudit('DELETE', 'suppliers', `Hapus supplier: ${existing?.name || id}`, id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
    },
  });
}

// Warehouse Rack hooks
export function useRacks() {
  return useQuery({
    queryKey: ['racks'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('warehouse_racks')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as WarehouseRack[];
    },
  });
}

export function useCreateRack() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (rack: Partial<WarehouseRack>) => {
      const { data, error } = await supabase
        .from('warehouse_racks')
        .insert(rack)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['racks'] });
    },
  });
}

export function useUpdateRack() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...rack }: Partial<WarehouseRack> & { id: string }) => {
      const { data, error } = await supabase
        .from('warehouse_racks')
        .update(rack)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['racks'] });
    },
  });
}

export function useDeleteRack() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('warehouse_racks').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['racks'] });
    },
  });
}

// Category hooks
export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('name', { ascending: true });
      if (error) throw error;
      return data as Category[];
    },
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (category: Partial<Category>) => {
      const { data, error } = await supabase
        .from('categories')
        .insert(category)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });
}

export function useDeleteCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('categories').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['spareparts'] });
    },
  });
}

// Sparepart hooks
export function useSpareparts(filters?: { search?: string; category?: string; supplier?: string; truckType?: string; sparepartType?: string; sparepartTypeIds?: string[] }) {
  return useQuery({
    queryKey: ['spareparts', filters],
    queryFn: async () => {
      let query = supabase
        .from('spareparts')
        .select('*, category:categories(*), supplier:suppliers(*), rack:warehouse_racks(*), truck_type:truck_types(*), sparepart_type:sparepart_types(*)')
        .order('created_at', { ascending: false });

      if (filters?.search) {
        query = query.or(`name.ilike.%${filters.search}%,code.ilike.%${filters.search}%`);
      }
      if (filters?.category) {
        query = query.eq('category_id', filters.category);
      }
      if (filters?.supplier) {
        query = query.eq('supplier_id', filters.supplier);
      }
      if (filters?.truckType) {
        query = query.eq('truck_type_id', filters.truckType);
      }
      if (filters?.sparepartType) {
        query = query.eq('sparepart_type_id', filters.sparepartType);
      }
      if (filters?.sparepartTypeIds && filters.sparepartTypeIds.length > 0) {
        query = query.in('sparepart_type_id', filters.sparepartTypeIds);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as Sparepart[];
    },
  });
}

export function useCreateSparepart() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (sparepart: Partial<Sparepart>) => {
      const { data, error } = await supabase
        .from('spareparts')
        .insert(sparepart)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['spareparts'] });
    },
  });
}

export function useUpdateSparepart() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...sparepart }: Partial<Sparepart> & { id: string }) => {
      const { data, error } = await supabase
        .from('spareparts')
        .update(sparepart)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['spareparts'] });
    },
  });
}

export function useDeleteSparepart() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('spareparts').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['spareparts'] });
    },
  });
}

// Stock In hooks
export function useStockIn(filters?: { startDate?: string; endDate?: string; supplier?: string }) {
  return useQuery({
    queryKey: ['stock-in', filters],
    queryFn: async () => {
      let query = supabase
        .from('stock_in')
        .select('*, sparepart:spareparts(*), supplier:suppliers(*), created_by_user:user_profiles!stock_in_created_by_fkey(*), vehicle:vehicles(*), driver:drivers(*)')
        .order('created_at', { ascending: false });

      if (filters?.startDate) {
        query = query.gte('date', filters.startDate);
      }
      if (filters?.endDate) {
        query = query.lte('date', filters.endDate);
      }
      if (filters?.supplier) {
        query = query.eq('supplier_id', filters.supplier);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as StockIn[];
    },
  });
}

export function useCreateStockIn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (stockIn: Partial<StockIn>) => {
      const { data, error } = await supabase
        .from('stock_in')
        .insert(stockIn)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-in'] });
      queryClient.invalidateQueries({ queryKey: ['spareparts'] });
    },
  });
}

export function useUpdateStockIn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (stockIn: Partial<StockIn> & { id: string }) => {
      const user = useAuthStore.getState().user;
      const { data, error } = await supabase.rpc('update_stock_in', {
        p_id: stockIn.id,
        p_date: stockIn.date || new Date().toISOString().split('T')[0],
        p_supplier_id: stockIn.supplier_id || null,
        p_sparepart_id: stockIn.sparepart_id!,
        p_quantity: Number(stockIn.quantity),
        p_buy_price: Number(stockIn.buy_price),
        p_invoice_number: stockIn.invoice_number || null,
        p_notes: stockIn.notes || null,
        p_vehicle_id: stockIn.vehicle_id || null,
        p_driver_id: stockIn.driver_id || null,
        p_created_by: user?.id || '',
      });
      if (error) throw error;
      if (!data.success) throw new Error(data.error || 'Gagal mengedit barang masuk');
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-in'] });
      queryClient.invalidateQueries({ queryKey: ['spareparts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
    },
  });
}

export function useDeleteStockIn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const user = useAuthStore.getState().user;
      const { data, error } = await supabase.rpc('delete_stock_in', {
        p_id: id,
        p_created_by: user?.id || '',
      });
      if (error) throw error;
      if (!data.success) throw new Error(data.error || 'Gagal menghapus barang masuk');
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-in'] });
      queryClient.invalidateQueries({ queryKey: ['spareparts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
    },
  });
}

// Stock Out hooks
export function useStockOut(filters?: { startDate?: string; endDate?: string; sparepart?: string }) {
  return useQuery({
    queryKey: ['stock-out', filters],
    queryFn: async () => {
      let query = supabase
        .from('stock_out')
        .select(`
          *,
          sparepart:spareparts(*),
          requester:user_profiles!stock_out_requester_id_fkey(*),
          created_by_user:user_profiles!stock_out_created_by_fkey(*),
          vehicle:vehicles(*),
          driver:drivers(*)
        `)
        .order('created_at', { ascending: false });

      if (filters?.startDate) {
        query = query.gte('date', filters.startDate);
      }
      if (filters?.endDate) {
        query = query.lte('date', filters.endDate);
      }
      if (filters?.sparepart) {
        query = query.eq('sparepart_id', filters.sparepart);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as StockOut[];
    },
  });
}

// Create stock out - direct insert + stock decrement in one atomic RPC
export function useCreateStockOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (stockOut: Partial<StockOut> & { requester_id?: string }) => {
      const user = useAuthStore.getState().user;
      const { data, error } = await supabase.rpc('create_direct_stock_out', {
        p_date: stockOut.date || new Date().toISOString().split('T')[0],
        p_sparepart_id: stockOut.sparepart_id!,
        p_quantity: Number(stockOut.quantity),
        p_requester_id: stockOut.requester_id || user?.id || '',
        p_destination: stockOut.destination || '',
        p_purpose: stockOut.purpose || '',
        p_notes: stockOut.notes || '',
        p_created_by: user?.id || '',
        p_vehicle_id: stockOut.vehicle_id || null,
        p_driver_id: stockOut.driver_id || null,
      });
      if (error) throw error;
      if (!data.success) throw new Error(data.error || 'Gagal membuat barang keluar');
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-out'] });
      queryClient.invalidateQueries({ queryKey: ['spareparts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
    },
  });
}

export function useUpdateStockOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (stockOut: Partial<StockOut> & { id: string }) => {
      const user = useAuthStore.getState().user;
      const { data, error } = await supabase.rpc('update_stock_out', {
        p_id: stockOut.id,
        p_date: stockOut.date || new Date().toISOString().split('T')[0],
        p_sparepart_id: stockOut.sparepart_id!,
        p_quantity: Number(stockOut.quantity),
        p_requester_id: stockOut.requester_id || null,
        p_destination: stockOut.destination || null,
        p_purpose: stockOut.purpose || null,
        p_notes: stockOut.notes || null,
        p_vehicle_id: stockOut.vehicle_id || null,
        p_driver_id: stockOut.driver_id || null,
        p_created_by: user?.id || '',
      });
      if (error) throw error;
      if (!data.success) throw new Error(data.error || 'Gagal mengedit barang keluar');
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-out'] });
      queryClient.invalidateQueries({ queryKey: ['spareparts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
    },
  });
}

export function useDeleteStockOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const user = useAuthStore.getState().user;
      const { data, error } = await supabase.rpc('delete_stock_out', {
        p_id: id,
        p_created_by: user?.id || '',
      });
      if (error) throw error;
      if (!data.success) throw new Error(data.error || 'Gagal menghapus barang keluar');
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-out'] });
      queryClient.invalidateQueries({ queryKey: ['spareparts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
    },
  });
}

// Audit Log hooks
export function useAuditLogs(filters?: { startDate?: string; endDate?: string; user?: string; action?: string }) {
  return useQuery({
    queryKey: ['audit-logs', filters],
    queryFn: async () => {
      let query = supabase
        .from('audit_logs')
        .select('*, user:user_profiles(*)')
        .order('created_at', { ascending: false })
        .limit(200);

      if (filters?.startDate) {
        query = query.gte('created_at', filters.startDate);
      }
      if (filters?.endDate) {
        query = query.lte('created_at', filters.endDate + 'T23:59:59');
      }
      if (filters?.user) {
        query = query.eq('user_id', filters.user);
      }
      if (filters?.action) {
        query = query.eq('action', filters.action);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as AuditLog[];
    },
  });
}

// Notification hooks
export function useNotifications() {
  return useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data as Notification[];
    },
  });
}

// Suspicious Activity hooks
export function useSuspiciousActivities() {
  return useQuery({
    queryKey: ['suspicious-activities'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('suspicious_activities')
        .select('*, user:user_profiles(*)')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data as SuspiciousActivity[];
    },
  });
}

// User Session hooks
export function useOnlineUsers() {
  return useQuery({
    queryKey: ['online-users'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_sessions')
        .select('*, user:user_profiles(*)')
        .eq('is_online', true)
        .order('last_activity', { ascending: false });
      if (error) throw error;
      return data as UserSession[];
    },
  });
}

// Dashboard Stats
export function useDashboardStats() {
  return useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async () => {
      const today = new Date().toISOString().split('T')[0];

      const [sparepartsRes, suppliersRes, usersRes, stockInRes, stockOutRes, approvalsRes, onlineRes, suspiciousRes] = await Promise.all([
        supabase.from('spareparts').select('id, current_stock, buy_price, min_stock', { count: 'exact' }),
        supabase.from('suppliers').select('id', { count: 'exact' }),
        supabase.from('user_profiles').select('id', { count: 'exact' }),
        supabase.from('stock_in').select('quantity').eq('date', today),
        supabase.from('stock_out').select('quantity').eq('date', today),
        supabase.from('approvals').select('id', { count: 'exact' }).eq('status', 'pending'),
        supabase.from('user_sessions').select('id', { count: 'exact' }).eq('is_online', true),
        supabase.from('suspicious_activities').select('id', { count: 'exact' }).eq('is_resolved', false),
      ]);

      const spareparts = sparepartsRes.data || [];
      const totalStock = spareparts.reduce((sum, s) => sum + (s.current_stock || 0), 0);
      const inventoryValue = spareparts.reduce((sum, s) => sum + (s.current_stock || 0) * (s.buy_price || 0), 0);
      const lowStockCount = spareparts.filter((s) => (s.current_stock || 0) < (s.min_stock || 0)).length;

      const stockInToday = (stockInRes.data || []).reduce((sum, s) => sum + s.quantity, 0);
      const stockOutToday = (stockOutRes.data || []).reduce((sum, s) => sum + s.quantity, 0);

      return {
        total_spareparts: sparepartsRes.count || 0,
        total_suppliers: suppliersRes.count || 0,
        total_users: usersRes.count || 0,
        total_stock: totalStock,
        inventory_value: inventoryValue,
        users_online: onlineRes.count || 0,
        stock_in_today: stockInToday,
        stock_out_today: stockOutToday,
        pending_approvals: approvalsRes.count || 0,
        low_stock_count: lowStockCount,
        suspicious_activities: suspiciousRes.count || 0,
      };
    },
  });
}
