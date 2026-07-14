import { useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../stores/authStore';
import type { UserProfile } from '../types/database';

export function useAuth() {
  const user = useAuthStore((s) => s.user);
  const isLoading = useAuthStore((s) => s.isLoading);
  const setUser = useAuthStore((s) => s.setUser);

  useEffect(() => {
    let mounted = true;

    const getProfile = async (userId: string) => {
      const { data: profile } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();
      return profile as UserProfile | null;
    };

    const updateLastActivity = async (userId: string) => {
      try {
        await supabase
          .from('user_profiles')
          .update({ last_activity: new Date().toISOString() })
          .eq('id', userId);
      } catch {
        // ignore
      }
    };

    const initSession = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (session?.user && mounted) {
          const profile = await getProfile(session.user.id);
          if (profile && mounted) {
            setUser(profile);
            updateLastActivity(profile.id);
          } else if (mounted) {
            setUser(null);
          }
        } else if (mounted) {
          setUser(null);
        }
      } catch {
        if (mounted) setUser(null);
      }
    };

    initSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;

      if (event === 'SIGNED_IN' && session?.user) {
        getProfile(session.user.id)
          .then((profile) => {
            if (profile && mounted) {
              setUser(profile);
              updateLastActivity(profile.id);
            }
          })
          .catch(() => {
            if (mounted) setUser(null);
          });
      } else if (event === 'SIGNED_OUT') {
        setUser(null);
      } else if (event === 'TOKEN_REFRESHED' && session?.user) {
        // Only refetch profile if we don't already have a user (avoids unnecessary re-renders)
        if (!useAuthStore.getState().user) {
          getProfile(session.user.id)
            .then((profile) => {
              if (profile && mounted) setUser(profile);
            })
            .catch(() => {
              // ignore profile fetch errors on token refresh
            });
        }
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [setUser]);

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
    isOwner: user?.role === 'owner',
    isAdmin: user?.role === 'admin',
    isEmployee: user?.role === 'employee',
  };
}
