import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type { UserProfile } from '../types/database';

interface AuthState {
  user: UserProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  setUser: (user: UserProfile | null) => void;
  setLoading: (loading: boolean) => void;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: true,
  isAuthenticated: false,
  setUser: (user) =>
    set({
      user,
      isAuthenticated: !!user,
      isLoading: false,
    }),
  setLoading: (isLoading) => set({ isLoading }),
  logout: async () => {
    try {
      const user = useAuthStore.getState().user;
      if (user) {
        try {
          await supabase.rpc('log_audit_action', {
            p_action: 'LOGOUT',
            p_table_name: 'auth',
            p_record_id: user.id,
            p_description: `User ${user.full_name} logged out`,
            p_data_before: null,
            p_data_after: null,
          });
        } catch {
          // ignore audit errors
        }
      }
      await supabase.auth.signOut();
    } catch (error) {
      console.error('Error signing out:', error);
    }
    set({
      user: null,
      isAuthenticated: false,
      isLoading: false,
    });
  },
}));
