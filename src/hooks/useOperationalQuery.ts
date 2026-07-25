import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../stores/authStore';

import type {
  MaintenanceRecord,
  SparepartUsageHistory,
  SparepartReplacementHistory,
  ServiceSchedule,
} from '../types/database';

async function prepAudit() {
  const user = useAuthStore.getState().user;

  if (user) {
    try {
      await supabase.rpc('set_config', {
        name: 'app.current_user_id',
        value: user.id,
      });
    } catch {
      // ignore
    }
  }
}

// ============================================================
// Sparepart Usage History
// ============================================================
export function useSparepartUsageHistory(filters?: {
  vehicleId?: string;
  sparepartTypeId?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
}) {
  return useQuery({
    queryKey: ['sparepart-usage-history', filters],
    queryFn: async () => {
      let query = supabase
        .from('sparepart_usage_history')
        .select(
          '*, vehicle:vehicles(*, truck_type:truck_types(*)), driver:drivers(*), sparepart:spareparts(*, sparepart_type:sparepart_types(*)), created_by_user:user_profiles(*)'
        )
        .order('usage_date', { ascending: false });

      if (filters?.vehicleId) query = query.eq('vehicle_id', filters.vehicleId);
      if (filters?.startDate) query = query.gte('usage_date', filters.startDate);
      if (filters?.endDate) query = query.lte('usage_date', filters.endDate);

      const { data, error } = await query;
      if (error) throw error;

      let result = data as (SparepartUsageHistory & {
        vehicle?: any;
        driver?: any;
        sparepart?: any;
        created_by_user?: any;
      })[];

      if (filters?.sparepartTypeId) {
        result = result.filter((r) => r.sparepart?.sparepart_type_id === filters.sparepartTypeId);
      }

      if (filters?.search) {
        const q = filters.search.toLowerCase();
        result = result.filter(
          (r) =>
            r.vehicle?.police_number?.toLowerCase().includes(q) ||
            r.driver?.name?.toLowerCase().includes(q) ||
            r.sparepart?.name?.toLowerCase().includes(q) ||
            r.sparepart?.code?.toLowerCase().includes(q)
        );
      }

      return result;
    },
  });
}
export function useCreateSparepartUsage() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Partial<SparepartUsageHistory>) => {
      await prepAudit();

      const user = useAuthStore.getState().user;

      const { data, error } = await supabase
        .from('sparepart_usage_history')
        .insert({
          ...payload,
          created_by: user?.id || null,
        })
        .select()
        .single();

      if (error) throw error;

      return data;
    },

    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: ['sparepart-usage-history'],
      });
    },
  });
}

export function useUpdateSparepartUsage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: Partial<SparepartUsageHistory> & { id: string }) => {
      await prepAudit();
      const { data, error } = await supabase
        .from('sparepart_usage_history')
        .update(payload)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sparepart-usage-history'] }),
  });
}

export function useDeleteSparepartUsage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await prepAudit();
      const { error } = await supabase.from('sparepart_usage_history').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sparepart-usage-history'] }),
  });
}

// ============================================================
// Sparepart Replacement History
// ============================================================
export function useSparepartReplacementHistory(filters?: {
  vehicleId?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
}) {
  return useQuery({
    queryKey: ['sparepart-replacement-history', filters],
    queryFn: async () => {
      let query = supabase
        .from('sparepart_replacement_history')
        .select(
          '*, vehicle:vehicles(*, truck_type:truck_types(*)), old_sparepart:spareparts!old_sparepart_id(*), new_sparepart:spareparts!new_sparepart_id(*), created_by_user:user_profiles(*)'
        )
        .order('replacement_date', { ascending: false });

      if (filters?.vehicleId) query = query.eq('vehicle_id', filters.vehicleId);
      if (filters?.startDate) query = query.gte('replacement_date', filters.startDate);
      if (filters?.endDate) query = query.lte('replacement_date', filters.endDate);

      const { data, error } = await query;
      if (error) throw error;

      let result = data as (SparepartReplacementHistory & {
        vehicle?: any;
        old_sparepart?: any;
        new_sparepart?: any;
        created_by_user?: any;
      })[];

      if (filters?.search) {
        const q = filters.search.toLowerCase();
        result = result.filter(
          (r) =>
            r.vehicle?.police_number?.toLowerCase().includes(q) ||
            r.old_sparepart?.name?.toLowerCase().includes(q) ||
            r.new_sparepart?.name?.toLowerCase().includes(q)
        );
      }

      return result;
    },
  });
}

export function useCreateSparepartReplacement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Partial<SparepartReplacementHistory>) => {
      await prepAudit();
      const user = useAuthStore.getState().user;
      const { data, error } = await supabase
        .from('sparepart_replacement_history')
        .insert({ ...payload, created_by: user?.id || null })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sparepart-replacement-history'] }),
  });
}

export function useUpdateSparepartReplacement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: Partial<SparepartReplacementHistory> & { id: string }) => {
      await prepAudit();
      const { data, error } = await supabase
        .from('sparepart_replacement_history')
        .update(payload)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sparepart-replacement-history'] }),
  });
}

export function useDeleteSparepartReplacement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await prepAudit();
      const { error } = await supabase.from('sparepart_replacement_history').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sparepart-replacement-history'] }),
  });
}

// ============================================================
// Service Schedules
// ============================================================
export function useServiceSchedules(filters?: {
  vehicleId?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
}) {
  return useQuery({
    queryKey: ['service-schedules', filters],
    queryFn: async () => {
      let query = supabase
        .from('service_schedules')
        .select('*, vehicle:vehicles(*, truck_type:truck_types(*), driver:drivers(*)), created_by_user:user_profiles(*)')
        .order('next_service_date', { ascending: true });

      if (filters?.vehicleId) query = query.eq('vehicle_id', filters.vehicleId);
      if (filters?.status) query = query.eq('status', filters.status);
      if (filters?.startDate) query = query.gte('next_service_date', filters.startDate);
      if (filters?.endDate) query = query.lte('next_service_date', filters.endDate);

      const { data, error } = await query;
      if (error) throw error;

      let result = data as (ServiceSchedule & {
        vehicle?: any;
        created_by_user?: any;
      })[];

      if (filters?.search) {
        const q = filters.search.toLowerCase();
        result = result.filter(
          (r) =>
            r.vehicle?.police_number?.toLowerCase().includes(q) ||
            r.service_type?.toLowerCase().includes(q)
        );
      }

      return result;
    },
  });
}

export function useCreateServiceSchedule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Partial<ServiceSchedule>) => {
      await prepAudit();
      const user = useAuthStore.getState().user;
      const { data, error } = await supabase
        .from('service_schedules')
        .insert({ ...payload, created_by: user?.id || null })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['service-schedules'] }),
  });
}

export function useUpdateServiceSchedule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: Partial<ServiceSchedule> & { id: string }) => {
      await prepAudit();
      const { data, error } = await supabase
        .from('service_schedules')
        .update(payload)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['service-schedules'] }),
  });
}

export function useDeleteServiceSchedule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await prepAudit();
      const { error } = await supabase.from('service_schedules').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['service-schedules'] }),
  });
}

// ============================================================
// Upcoming Service Schedules (for dashboard reminders)
// ============================================================
export function useUpcomingServiceSchedules(daysAhead = 7) {
  return useQuery({
    queryKey: ['upcoming-service-schedules', daysAhead],
    queryFn: async () => {
      const today = new Date().toISOString().split('T')[0];
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + daysAhead);
      const future = futureDate.toISOString().split('T')[0];

      const { data, error } = await supabase
        .from('service_schedules')
        .select('*, vehicle:vehicles(*, truck_type:truck_types(*), driver:drivers(*))')
        .eq('reminder', true)
        .in('status', ['scheduled', 'in_progress'])
        .lte('next_service_date', future)
        .order('next_service_date', { ascending: true });

      if (error) throw error;
      return data as (ServiceSchedule & { vehicle?: any })[];
    },
  });
}

// ============================================================
// Vehicle History (aggregated)
// ============================================================
export function useVehicleHistory(vehicleId: string) {
  return useQuery({
    queryKey: ['vehicle-history', vehicleId],
    queryFn: async () => {
      const [stockInRes, stockOutRes, maintenanceRes, replacementRes, expenseRes, serviceRes] = await Promise.all([
        supabase
          .from('stock_in')
          .select('*, sparepart:spareparts(*, sparepart_type:sparepart_types(*)), supplier:suppliers(*), created_by_user:user_profiles(*)')
          .eq('vehicle_id', vehicleId)
          .order('date', { ascending: false }),
        supabase
          .from('stock_out')
          .select('*, sparepart:spareparts(*, sparepart_type:sparepart_types(*)), created_by_user:user_profiles(*)')
          .eq('vehicle_id', vehicleId)
          .order('date', { ascending: false }),
        supabase
          .from('maintenance_records')
          .select('*, items:maintenance_items(*, sparepart:spareparts(*)), created_by_user:user_profiles(*)')
          .eq('vehicle_id', vehicleId)
          .order('maintenance_date', { ascending: false }),
        supabase
          .from('sparepart_replacement_history')
          .select('*, old_sparepart:spareparts!old_sparepart_id(*), new_sparepart:spareparts!new_sparepart_id(*), created_by_user:user_profiles(*)')
          .eq('vehicle_id', vehicleId)
          .order('replacement_date', { ascending: false }),
        supabase
          .from('expenses_truck')
          .select('*, created_by_user:user_profiles(*)')
          .eq('vehicle_id', vehicleId)
          .order('date', { ascending: false }),
        supabase
          .from('service_schedules')
          .select('*, created_by_user:user_profiles(*)')
          .eq('vehicle_id', vehicleId)
          .order('next_service_date', { ascending: false }),
      ]);

      return {
        stockIn: stockInRes.data || [],
        stockOut: stockOutRes.data || [],
        maintenance: maintenanceRes.data || [],
        replacements: replacementRes.data || [],
        expenses: expenseRes.data || [],
        serviceSchedules: serviceRes.data || [],
      };
    },
    enabled: !!vehicleId,
  });
}
