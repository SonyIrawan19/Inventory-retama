import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../stores/authStore';
import type {
  TruckType,
  SparepartType,
  Driver,
  Vehicle,
  MaintenanceRecord,
  MaintenanceItem,
  MaintenanceInterval,
  ExpenseTruck,
  ExpenseOperational,
} from '../types/database';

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

// ============================================================
// Truck Types
// ============================================================
export function useTruckTypes() {
  return useQuery({
    queryKey: ['truck-types'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('truck_types')
        .select('*')
        .order('name', { ascending: true });
      if (error) throw error;
      return data as TruckType[];
    },
  });
}

export function useCreateTruckType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (t: Partial<TruckType>) => {
      await prepAudit();
      const { data, error } = await supabase.from('truck_types').insert(t).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['truck-types'] });
      qc.invalidateQueries({ queryKey: ['vehicles'] });
    },
  });
}

export function useUpdateTruckType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...t }: Partial<TruckType> & { id: string }) => {
      await prepAudit();
      const { data, error } = await supabase.from('truck_types').update(t).eq('id', id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['truck-types'] });
      qc.invalidateQueries({ queryKey: ['vehicles'] });
    },
  });
}

export function useDeleteTruckType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await prepAudit();
      const { error } = await supabase.from('truck_types').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['truck-types'] });
      qc.invalidateQueries({ queryKey: ['vehicles'] });
    },
  });
}

// ============================================================
// Sparepart Types
// ============================================================
export function useSparepartTypes() {
  return useQuery({
    queryKey: ['sparepart-types'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sparepart_types')
        .select('*')
        .order('name', { ascending: true });
      if (error) throw error;
      return data as SparepartType[];
    },
  });
}

export function useCreateSparepartType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (t: Partial<SparepartType>) => {
      await prepAudit();
      const { data, error } = await supabase.from('sparepart_types').insert(t).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sparepart-types'] }),
  });
}

export function useUpdateSparepartType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...t }: Partial<SparepartType> & { id: string }) => {
      await prepAudit();
      const { data, error } = await supabase.from('sparepart_types').update(t).eq('id', id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sparepart-types'] }),
  });
}

export function useDeleteSparepartType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await prepAudit();
      const { error } = await supabase.from('sparepart_types').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sparepart-types'] }),
  });
}

// ============================================================
// Drivers
// ============================================================
export function useDrivers() {
  return useQuery({
    queryKey: ['drivers'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('drivers')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as Driver[];
    },
  });
}

export function useCreateDriver() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (d: Partial<Driver>) => {
      await prepAudit();
      const { data, error } = await supabase.from('drivers').insert(d).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['drivers'] });
      qc.invalidateQueries({ queryKey: ['vehicles'] });
      qc.invalidateQueries({ queryKey: ['maintenance-records'] });
      qc.invalidateQueries({ queryKey: ['expenses-truck'] });
    },
  });
}

export function useUpdateDriver() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...d }: Partial<Driver> & { id: string }) => {
      await prepAudit();
      const { data, error } = await supabase.from('drivers').update(d).eq('id', id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['drivers'] });
      qc.invalidateQueries({ queryKey: ['vehicles'] });
      qc.invalidateQueries({ queryKey: ['maintenance-records'] });
      qc.invalidateQueries({ queryKey: ['expenses-truck'] });
    },
  });
}

export function useDeleteDriver() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await prepAudit();
      const { error } = await supabase.from('drivers').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['drivers'] });
      qc.invalidateQueries({ queryKey: ['vehicles'] });
      qc.invalidateQueries({ queryKey: ['maintenance-records'] });
      qc.invalidateQueries({ queryKey: ['expenses-truck'] });
    },
  });
}

// ============================================================
// Vehicles
// ============================================================
export function useVehicles(filters?: { search?: string; truckType?: string; status?: string }) {
  return useQuery({
    queryKey: ['vehicles', filters],
    queryFn: async () => {
      let query = supabase
        .from('vehicles')
        .select('*, truck_type:truck_types(*), driver:drivers(*)')
        .order('created_at', { ascending: false });

      if (filters?.search) {
        query = query.or(`police_number.ilike.%${filters.search}%,truck_brand.ilike.%${filters.search}%`);
      }
      if (filters?.truckType) {
        query = query.eq('truck_type_id', filters.truckType);
      }
      if (filters?.status) {
        query = query.eq('status', filters.status);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as Vehicle[];
    },
  });
}

export function useCreateVehicle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: Partial<Vehicle>) => {
      await prepAudit();
      const { data, error } = await supabase.from('vehicles').insert(v).select().single();
      if (error) throw error;
      try {
        await supabase.rpc('log_audit_action', {
          p_action: 'INSERT', p_table_name: 'vehicles', p_record_id: data.id,
          p_description: `Tambah kendaraan: ${v.police_number}`, p_data_before: null, p_data_after: null,
        });
      } catch {}
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['vehicles'] });
      qc.invalidateQueries({ queryKey: ['maintenance-reminders'] });
      qc.invalidateQueries({ queryKey: ['fleet-dashboard-stats'] });
    },
  });
}

export function useUpdateVehicle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...v }: Partial<Vehicle> & { id: string }) => {
      await prepAudit();
      const { data, error } = await supabase.from('vehicles').update(v).eq('id', id).select().single();
      if (error) throw error;
      try {
        await supabase.rpc('log_audit_action', {
          p_action: 'UPDATE', p_table_name: 'vehicles', p_record_id: id,
          p_description: `Edit kendaraan: ${v.police_number || id}`, p_data_before: null, p_data_after: null,
        });
      } catch {}
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['vehicles'] });
      qc.invalidateQueries({ queryKey: ['maintenance-reminders'] });
      qc.invalidateQueries({ queryKey: ['fleet-dashboard-stats'] });
    },
  });
}

export function useDeleteVehicle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await prepAudit();
      const { data: existing } = await supabase.from('vehicles').select('police_number').eq('id', id).maybeSingle();
      const { error } = await supabase.from('vehicles').delete().eq('id', id);
      if (error) throw error;
      try {
        await supabase.rpc('log_audit_action', {
          p_action: 'DELETE', p_table_name: 'vehicles', p_record_id: id,
          p_description: `Hapus kendaraan: ${existing?.police_number || id}`, p_data_before: null, p_data_after: null,
        });
      } catch {}
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['vehicles'] });
      qc.invalidateQueries({ queryKey: ['maintenance-reminders'] });
      qc.invalidateQueries({ queryKey: ['fleet-dashboard-stats'] });
    },
  });
}

// ============================================================
// Maintenance Intervals (settings)
// ============================================================
export function useMaintenanceIntervals() {
  return useQuery({
    queryKey: ['maintenance-intervals'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('maintenance_intervals')
        .select('*')
        .order('type', { ascending: true });
      if (error) throw error;
      return data as MaintenanceInterval[];
    },
  });
}

export function useUpdateMaintenanceInterval() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...m }: Partial<MaintenanceInterval> & { id: string }) => {
      await prepAudit();
      const { data, error } = await supabase
        .from('maintenance_intervals')
        .update(m)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['maintenance-intervals'] });
      qc.invalidateQueries({ queryKey: ['maintenance-reminders'] });
      qc.invalidateQueries({ queryKey: ['fleet-dashboard-stats'] });
    },
  });
}

// ============================================================
// Maintenance Records
// ============================================================
export function useMaintenanceRecords(filters?: {
  type?: string;
  vehicleId?: string;
  startDate?: string;
  endDate?: string;
}) {
  return useQuery({
    queryKey: ['maintenance-records', filters],
    queryFn: async () => {
      let query = supabase
        .from('maintenance_records')
        .select(`
          *,
          vehicle:vehicles(*, truck_type:truck_types(*), driver:drivers(*)),
          driver:drivers(*),
          truck_type:truck_types(*),
          created_by_user:user_profiles(*),
          items:maintenance_items(
            *,
            sparepart:spareparts(*)
          )
        `)
        .order('maintenance_date', { ascending: false });

      if (filters?.type) {
        query = query.eq('type', filters.type);
      }

      if (filters?.vehicleId) {
        query = query.eq('vehicle_id', filters.vehicleId);
      }

      if (filters?.startDate) {
        query = query.gte('maintenance_date', filters.startDate);
      }

      if (filters?.endDate) {
        query = query.lte('maintenance_date', filters.endDate);
      }

      const { data, error } = await query;

      console.log("========== Maintenance ==========");
      console.log("Filters :", filters);
      console.log("Error   :", error);
      console.log("Data    :", data);
      console.log("================================");

      if (error) {
        console.error(error);
        throw error;
      }

      return data as (MaintenanceRecord & {
        items?: (MaintenanceItem & { sparepart?: any })[];
      })[];
    },
  });
}

export interface MaintenanceItemInput {
  sparepart_id: string;
  quantity: number;
  replacement_type?: string | null;
}

export function useCreateMaintenance() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      record: Omit<
        MaintenanceRecord,
        'id' |
        'created_at' |
        'updated_at' |
        'items' |
        'vehicle' |
        'driver' |
        'truck_type' |
        'created_by_user' |
        'created_by'
      >;
      items: MaintenanceItemInput[];
    }) => {
      await prepAudit();

      const user = useAuthStore.getState().user;

      // 1. Simpan maintenance
      const { data: record, error: recErr } = await supabase
        .from('maintenance_records')
        .insert({
          ...payload.record,
          created_by: user?.id || null,
        })
        .select()
        .single();

      if (recErr) throw recErr;

      if (payload.items.length > 0) {
        // 2. Simpan item maintenance
        const items = payload.items.map((it) => ({
          maintenance_record_id: record.id,
          sparepart_id: it.sparepart_id,
          quantity: it.quantity,
          replacement_type: it.replacement_type || null,
        }));

        const { error: itemErr } = await supabase
          .from('maintenance_items')
          .insert(items);

        if (itemErr) throw itemErr;

        // 3. Otomatis simpan ke Riwayat Pemakaian Sparepart
        const usageHistory = payload.items.map((it) => ({
          vehicle_id: record.vehicle_id,
          driver_id: record.driver_id || null,
          sparepart_id: it.sparepart_id,
          quantity: it.quantity,
          usage_date: record.maintenance_date,
          kilometer: record.kilometer || null,
          notes: record.notes || null,
          created_by: user?.id || null,
        }));

        const { error: usageErr } = await supabase
          .from('sparepart_usage_history')
          .insert(usageHistory);

        if (usageErr) throw usageErr;
      }

      return record;
    },

    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['maintenance-records'] });
      qc.invalidateQueries({ queryKey: ['spareparts'] });
      qc.invalidateQueries({ queryKey: ['stock-out'] });

      // Refresh Riwayat Pemakaian Sparepart
      qc.invalidateQueries({
        queryKey: ['sparepart-usage-history'],
      });

      qc.invalidateQueries({ queryKey: ['maintenance-reminders'] });
      qc.invalidateQueries({ queryKey: ['fleet-dashboard-stats'] });
    },
  });
}

export function useDeleteMaintenance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await prepAudit();
      const { error } = await supabase.from('maintenance_records').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['maintenance-records'] });
      qc.invalidateQueries({ queryKey: ['spareparts'] });
      qc.invalidateQueries({ queryKey: ['stock-out'] });
      qc.invalidateQueries({ queryKey: ['maintenance-reminders'] });
      qc.invalidateQueries({ queryKey: ['fleet-dashboard-stats'] });
    },
  });
}

export function useUpdateMaintenance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      id: string;
      record: Partial<Omit<MaintenanceRecord, 'id' | 'created_at' | 'updated_at' | 'items' | 'vehicle' | 'driver' | 'truck_type' | 'created_by_user' | 'created_by'>>;
      items?: MaintenanceItemInput[];
    }) => {
      await prepAudit();
      const { id, record, items } = payload;
      const { data: updated, error: recErr } = await supabase
        .from('maintenance_records')
        .update(record)
        .eq('id', id)
        .select()
        .single();
      if (recErr) throw recErr;

      if (items !== undefined) {
        // Delete old items — AFTER DELETE trigger (reverse_maintenance_item) restores stock
        const { error: delErr } = await supabase.from('maintenance_items').delete().eq('maintenance_record_id', id);
        if (delErr) throw delErr;

        // Insert new items — AFTER INSERT trigger (process_maintenance_item) deducts stock
        if (items.length > 0) {
          const newItems = items.map((it) => ({
            maintenance_record_id: id,
            sparepart_id: it.sparepart_id,
            quantity: it.quantity,
            replacement_type: it.replacement_type || null,
          }));
          const { error: itemErr } = await supabase.from('maintenance_items').insert(newItems);
          if (itemErr) throw itemErr;
        }
      }

      return updated;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['maintenance-records'] });
      qc.invalidateQueries({ queryKey: ['spareparts'] });
      qc.invalidateQueries({ queryKey: ['stock-out'] });
      qc.invalidateQueries({ queryKey: ['maintenance-reminders'] });
      qc.invalidateQueries({ queryKey: ['fleet-dashboard-stats'] });
    },
  });
}

// ============================================================
// Expenses Truck
// ============================================================
export function useExpensesTruck(filters?: {
  startDate?: string;
  endDate?: string;
  vehicleId?: string;
  expenseType?: string;
}) {
  return useQuery({
    queryKey: ['expenses-truck', filters],
    queryFn: async () => {
      let query = supabase
        .from('expenses_truck')
        .select('*, vehicle:vehicles(*, truck_type:truck_types(*)), driver:drivers(*), truck_type:truck_types(*), created_by_user:user_profiles(*)')
        .order('date', { ascending: false });

      if (filters?.startDate) {
        query = query.gte('date', filters.startDate);
      }
      if (filters?.endDate) {
        query = query.lte('date', filters.endDate);
      }
      if (filters?.vehicleId) {
        query = query.eq('vehicle_id', filters.vehicleId);
      }
      if (filters?.expenseType) {
        query = query.eq('expense_type', filters.expenseType);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as ExpenseTruck[];
    },
  });
}

export function useCreateExpenseTruck() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (e: Partial<ExpenseTruck>) => {
      await prepAudit();
      const user = useAuthStore.getState().user;
      const { data, error } = await supabase
        .from('expenses_truck')
        .insert({ ...e, created_by: user?.id || null })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['expenses-truck'] });
      qc.invalidateQueries({ queryKey: ['fleet-dashboard-stats'] });
      qc.invalidateQueries({ queryKey: ['monthly-recap'] });
    },
  });
}

export function useDeleteExpenseTruck() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await prepAudit();
      const { error } = await supabase.from('expenses_truck').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['expenses-truck'] });
      qc.invalidateQueries({ queryKey: ['fleet-dashboard-stats'] });
      qc.invalidateQueries({ queryKey: ['monthly-recap'] });
    },
  });
}

export function useUpdateExpenseTruck() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { id: string; data: Record<string, unknown> }) => {
      await prepAudit();
      const { error } = await supabase.from('expenses_truck').update(payload.data).eq('id', payload.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['expenses-truck'] });
      qc.invalidateQueries({ queryKey: ['fleet-dashboard-stats'] });
      qc.invalidateQueries({ queryKey: ['monthly-recap'] });
    },
  });
}

// ============================================================
// Expenses Operational
// ============================================================
export function useExpensesOperational(filters?: {
  startDate?: string;
  endDate?: string;
  category?: string;
}) {
  return useQuery({
    queryKey: ['expenses-operational', filters],
    queryFn: async () => {
      let query = supabase
        .from('expenses_operational')
        .select('*, created_by_user:user_profiles(*)')
        .order('date', { ascending: false });

      if (filters?.startDate) {
        query = query.gte('date', filters.startDate);
      }
      if (filters?.endDate) {
        query = query.lte('date', filters.endDate);
      }
      if (filters?.category) {
        query = query.eq('category', filters.category);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as ExpenseOperational[];
    },
  });
}

export function useCreateExpenseOperational() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (e: Partial<ExpenseOperational>) => {
      await prepAudit();
      const user = useAuthStore.getState().user;
      const { data, error } = await supabase
        .from('expenses_operational')
        .insert({ ...e, created_by: user?.id || null })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['expenses-operational'] });
      qc.invalidateQueries({ queryKey: ['fleet-dashboard-stats'] });
      qc.invalidateQueries({ queryKey: ['monthly-recap'] });
    },
  });
}

export function useDeleteExpenseOperational() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await prepAudit();
      const { error } = await supabase.from('expenses_operational').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['expenses-operational'] });
      qc.invalidateQueries({ queryKey: ['fleet-dashboard-stats'] });
      qc.invalidateQueries({ queryKey: ['monthly-recap'] });
    },
  });
}

export function useUpdateExpenseOperational() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { id: string; data: Record<string, unknown> }) => {
      await prepAudit();
      const { error } = await supabase.from('expenses_operational').update(payload.data).eq('id', payload.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['expenses-operational'] });
      qc.invalidateQueries({ queryKey: ['fleet-dashboard-stats'] });
      qc.invalidateQueries({ queryKey: ['monthly-recap'] });
    },
  });
}

// ============================================================
// Fleet Dashboard Stats + Reminders
// ============================================================

export function useFleetDashboardStats() {
  return useQuery({
    queryKey: ['fleet-dashboard-stats'],
    queryFn: async () => {
      const today = new Date().toISOString().split('T')[0];
      const monthStart = new Date();
      monthStart.setDate(1);
      const monthStartStr = monthStart.toISOString().split('T')[0];

      const [
        vehiclesRes,
        driversRes,
        maintRes,
        intervalsRes,
        expTruckTodayRes,
        expTruckMonthRes,
        expOpTodayRes,
        expOpMonthRes,
      ] = await Promise.all([
        supabase.from('vehicles').select('id, status'),
        supabase.from('drivers').select('id, status'),
        supabase.from('maintenance_records').select('id, vehicle_id, type, maintenance_date'),
        supabase.from('maintenance_intervals').select('type, interval_days'),
        supabase.from('expenses_truck').select('amount').eq('date', today),
        supabase.from('expenses_truck').select('amount, date').gte('date', monthStartStr),
        supabase.from('expenses_operational').select('amount').eq('date', today),
        supabase.from('expenses_operational').select('amount, date').gte('date', monthStartStr),
      ]);

      const vehicles = vehiclesRes.data || [];
      const drivers = driversRes.data || [];
      const maintenance = maintRes.data || [];
      const intervals = intervalsRes.data || [];
      const expTruckToday = (expTruckTodayRes.data || []).reduce((s, e) => s + Number(e.amount || 0), 0);
      const expTruckMonth = (expTruckMonthRes.data || []).reduce((s, e) => s + Number(e.amount || 0), 0);
      const expOpToday = (expOpTodayRes.data || []).reduce((s, e) => s + Number(e.amount || 0), 0);
      const expOpMonth = (expOpMonthRes.data || []).reduce((s, e) => s + Number(e.amount || 0), 0);

      // Count vehicles needing maintenance (overdue or due reminders)
      const intervalMap: Record<string, number> = {};
      intervals.forEach((i) => {
        intervalMap[i.type] = i.interval_days;
      });

      const now = new Date();
      const vehiclesNeedingMaintenance = new Set<string>();
      maintenance.forEach((m) => {
        const interval = intervalMap[m.type] || 30;
        const lastDate = new Date(m.maintenance_date);
        const nextDue = new Date(lastDate);
        nextDue.setDate(nextDue.getDate() + interval);
        if (nextDue <= now) {
          vehiclesNeedingMaintenance.add(m.vehicle_id);
        }
      });

      return {
        total_vehicles: vehicles.length,
        active_vehicles: vehicles.filter((v) => v.status === 'active').length,
        total_drivers: drivers.length,
        active_drivers: drivers.filter((d) => d.status === 'active').length,
        total_maintenance: maintenance.length,
        vehicles_needing_maintenance: vehiclesNeedingMaintenance.size,
        expense_today: expTruckToday + expOpToday,
        expense_this_month: expTruckMonth + expOpMonth,
      };
    },
  });
}

export function useMaintenanceReminders() {
  return useQuery({
    queryKey: ['maintenance-reminders'],
    queryFn: async () => {
      const [vehiclesRes, maintenanceRes, intervalsRes] = await Promise.all([
        supabase.from('vehicles').select('id, police_number, truck_type_id, driver_id, truck_type:truck_types(name), driver:drivers(name)'),
        supabase.from('maintenance_records').select('vehicle_id, type, maintenance_date').order('maintenance_date', { ascending: false }),
        supabase.from('maintenance_intervals').select('type, interval_days'),
      ]);

      const vehicles = vehiclesRes.data || [];
      const allMaintenance = maintenanceRes.data || [];
      const intervals = intervalsRes.data || [];
      const intervalMap: Record<string, number> = {};
      intervals.forEach((i) => {
        intervalMap[i.type] = i.interval_days;
      });

      const now = new Date();
      const reminders: any[] = [];

      vehicles.forEach((v: any) => {
        // Use all interval types from the database (dynamic, not hardcoded)
        Object.keys(intervalMap).forEach((type) => {
          // Find last maintenance for this vehicle + type (records are ordered desc, take first match)
          const last = allMaintenance.find((m) => m.vehicle_id === v.id && m.type === type);
          const interval = intervalMap[type] || 30;

          if (!last) {
            reminders.push({
              vehicle_id: v.id,
              police_number: v.police_number,
              driver_name: v.driver?.name || null,
              truck_type_name: v.truck_type?.name || null,
              type,
              last_maintenance_date: null,
              next_due_date: null,
              interval_days: interval,
              status: 'never',
              days_remaining: null,
            });
            return;
          }

          const lastDate = new Date(last.maintenance_date);
          const nextDue = new Date(lastDate);
          nextDue.setDate(nextDue.getDate() + interval);
          const diffMs = nextDue.getTime() - now.getTime();
          const daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

          let status: 'overdue' | 'due' | 'upcoming' | 'never' = 'upcoming';
          if (daysRemaining < 0) status = 'overdue';
          else if (daysRemaining <= 7) status = 'due';

          reminders.push({
            vehicle_id: v.id,
            police_number: v.police_number,
            driver_name: v.driver?.name || null,
            truck_type_name: v.truck_type?.name || null,
            type,
            last_maintenance_date: last.maintenance_date,
            next_due_date: nextDue.toISOString().split('T')[0],
            interval_days: interval,
            status,
            days_remaining: daysRemaining,
          });
        });
      });

      return reminders;
    },
  });
}

// Monthly recap for reports (pengeluaran truck + operational per month)
export function useMonthlyRecap(year?: number) {
  return useQuery({
    queryKey: ['monthly-recap', year],
    queryFn: async () => {
      const y = year || new Date().getFullYear();
      const start = `${y}-01-01`;
      const end = `${y}-12-31`;

      const [expTruckRes, expOpRes, stockInRes, stockOutRes] = await Promise.all([
        supabase.from('expenses_truck').select('amount, date').gte('date', start).lte('date', end),
        supabase.from('expenses_operational').select('amount, date').gte('date', start).lte('date', end),
        supabase.from('stock_in').select('quantity, buy_price, date').gte('date', start).lte('date', end),
        supabase.from('stock_out').select('quantity, date').gte('date', start).lte('date', end),
      ]);

      const months = Array.from({ length: 12 }, (_, i) => ({
        month: new Date(y, i, 1).toLocaleDateString('id-ID', { month: 'short' }),
        expense_truck: 0,
        expense_operational: 0,
        stock_in_qty: 0,
        stock_out_qty: 0,
        total_expense: 0,
      }));

      (expTruckRes.data || []).forEach((e: any) => {
        const m = new Date(e.date).getMonth();
        months[m].expense_truck += Number(e.amount || 0);
        months[m].total_expense += Number(e.amount || 0);
      });
      (expOpRes.data || []).forEach((e: any) => {
        const m = new Date(e.date).getMonth();
        months[m].expense_operational += Number(e.amount || 0);
        months[m].total_expense += Number(e.amount || 0);
      });
      (stockInRes.data || []).forEach((s: any) => {
        const m = new Date(s.date).getMonth();
        months[m].stock_in_qty += Number(s.quantity || 0);
      });
      (stockOutRes.data || []).forEach((s: any) => {
        const m = new Date(s.date).getMonth();
        months[m].stock_out_qty += Number(s.quantity || 0);
      });

      return months;
    },
  });
}

// Chart data: stock in/out last 6 months
export function useStockMovementChart() {
  return useQuery({
    queryKey: ['stock-movement-chart'],
    queryFn: async () => {
      const months: { month: string; masuk: number; keluar: number }[] = [];
      const now = new Date();
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const start = d.toISOString().split('T')[0];
        const endD = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
        const end = endD.toISOString().split('T')[0];
        const [inRes, outRes] = await Promise.all([
          supabase.from('stock_in').select('quantity').gte('date', start).lte('date', end),
          supabase.from('stock_out').select('quantity').gte('date', start).lte('date', end),
        ]);
        months.push({
          month: d.toLocaleDateString('id-ID', { month: 'short' }),
          masuk: (inRes.data || []).reduce((s, r) => s + Number(r.quantity || 0), 0),
          keluar: (outRes.data || []).reduce((s, r) => s + Number(r.quantity || 0), 0),
        });
      }
      return months;
    },
  });
}

// Chart data: expenses last 6 months
export function useExpenseChart() {
  return useQuery({
    queryKey: ['expense-chart'],
    queryFn: async () => {
      const months: { month: string; truck: number; operasional: number }[] = [];
      const now = new Date();
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const start = d.toISOString().split('T')[0];
        const endD = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
        const end = endD.toISOString().split('T')[0];
        const [tRes, oRes] = await Promise.all([
          supabase.from('expenses_truck').select('amount').gte('date', start).lte('date', end),
          supabase.from('expenses_operational').select('amount').gte('date', start).lte('date', end),
        ]);
        months.push({
          month: d.toLocaleDateString('id-ID', { month: 'short' }),
          truck: (tRes.data || []).reduce((s, r) => s + Number(r.amount || 0), 0),
          operasional: (oRes.data || []).reduce((s, r) => s + Number(r.amount || 0), 0),
        });
      }
      return months;
    },
  });
}

// Chart data: sparepart usage by type (from maintenance_items + stock_out)
export function useSparepartUsageChart() {
  return useQuery({
    queryKey: ['sparepart-usage-chart'],
    queryFn: async () => {
      // Count stock_out per sparepart in last 90 days, grouped by sparepart_type
      const ninetyAgo = new Date();
      ninetyAgo.setDate(ninetyAgo.getDate() - 90);
      const start = ninetyAgo.toISOString().split('T')[0];

      const { data, error } = await supabase
        .from('stock_out')
        .select('quantity, sparepart:spareparts(sparepart_type_id, sparepart_type:sparepart_types(name))')
        .gte('date', start);

      if (error) throw error;

      const usageMap: Record<string, number> = {};
      (data || []).forEach((r: any) => {
        const name = r.sparepart?.sparepart_type?.name || 'Lainnya';
        usageMap[name] = (usageMap[name] || 0) + Number(r.quantity || 0);
      });

      return Object.entries(usageMap)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 6);
    },
  });
}

// Low stock spareparts list for dashboard
export function useLowStockSpareparts() {
  return useQuery({
    queryKey: ['low-stock-spareparts'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('spareparts')
        .select('id, code, name, current_stock, min_stock, unit, sparepart_type:sparepart_types(name)')
        .order('current_stock', { ascending: true })
        .limit(10);
      if (error) throw error;
      return (data || []).filter((s: any) => s.current_stock < s.min_stock);
    },
  });
}

export function useSparepartCategoryStats() {
  return useQuery({
    queryKey: ['sparepart-category-stats'],
    queryFn: async () => {
      const { data: types } = await supabase.from('sparepart_types').select('id, name');
      if (!types) return { ban: 0, oli: 0, filter: 0, lainnya: 0 };

      const findId = (name: string) => types.find((t) => t.name.toLowerCase() === name.toLowerCase())?.id;
      const banId = findId('ban');
      const oliId = findId('oli');
      const filterId = findId('filter');
      const knownIds = [banId, oliId, filterId].filter(Boolean) as string[];

      const { data: allSpareparts } = await supabase.from('spareparts').select('id, sparepart_type_id');

      const ban = (allSpareparts || []).filter((s: any) => s.sparepart_type_id === banId).length;
      const oli = (allSpareparts || []).filter((s: any) => s.sparepart_type_id === oliId).length;
      const filter = (allSpareparts || []).filter((s: any) => s.sparepart_type_id === filterId).length;
      const lainnya = (allSpareparts || []).filter((s: any) => !knownIds.includes(s.sparepart_type_id)).length;

      return { ban, oli, filter, lainnya };
    },
  });
}

// =========================================================
// Maintenance Types CRUD
// =========================================================
export function useMaintenanceTypes() {
  return useQuery({
    queryKey: ['maintenance-types'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('maintenance_types')
        .select('*')
        .order('name');
      if (error) throw error;
      return data as MaintenanceTypeRow[];
    },
  });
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

export function useCreateMaintenanceType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { name: string; description?: string; default_interval_days?: number | null; default_interval_km?: number | null }) => {
      await prepAudit();
      const { error } = await supabase.from('maintenance_types').insert(data);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['maintenance-types'] });
      qc.invalidateQueries({ queryKey: ['maintenance-records'] });
    },
  });
}

export function useUpdateMaintenanceType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { id: string; data: Record<string, unknown> }) => {
      await prepAudit();
      const { error } = await supabase.from('maintenance_types').update(payload.data).eq('id', payload.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['maintenance-types'] });
      qc.invalidateQueries({ queryKey: ['maintenance-records'] });
    },
  });
}

export function useDeleteMaintenanceType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await prepAudit();
      const { error } = await supabase.from('maintenance_types').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['maintenance-types'] });
      qc.invalidateQueries({ queryKey: ['maintenance-records'] });
    },
  });
}
