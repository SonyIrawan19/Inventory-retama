import { Activity, User, Clock } from 'lucide-react';
import { Card, CardContent, Badge, Loading, EmptyState } from '../../components/ui';
import { useOnlineUsers } from '../../hooks';
import { formatDateTime } from '../../lib/utils';
import { useEffect } from 'react';
import { supabase } from '../../lib/supabase';

export function OnlineUsersPage() {
  const { data: onlineUsers, isLoading } = useOnlineUsers();

  useEffect(() => {
    const channel = supabase
      .channel('user_sessions_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'user_sessions' },
        () => {
          // Refetch data when sessions change
          window.location.reload();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  if (isLoading) {
    return <Loading text="Memuat data user online..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            User Online
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            Monitoring aktivitas user secara realtime
          </p>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-lg bg-green-50 dark:bg-green-900/20">
                <Activity className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">User Online</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {onlineUsers?.length || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Users List */}
      {onlineUsers && onlineUsers.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {onlineUsers.map((session) => (
            <Card key={session.id} className="hover:shadow-lg transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-white text-lg font-medium">
                        {session.user?.full_name?.charAt(0) || 'U'}
                      </div>
                      <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-green-500 rounded-full border-2 border-white dark:border-gray-800"></div>
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900 dark:text-gray-100">
                        {session.user?.full_name}
                      </p>
                      <Badge
                        variant={
                          session.user?.role === 'owner'
                            ? 'danger'
                            : session.user?.role === 'admin'
                            ? 'info'
                            : 'default'
                        }
                      >
                        {session.user?.role === 'owner'
                          ? 'Owner'
                          : session.user?.role === 'admin'
                          ? 'Admin'
                          : 'Karyawan'}
                      </Badge>
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Clock className="w-4 h-4" />
                    Login: {formatDateTime(session.login_at)}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Activity className="w-4 h-4" />
                    Aktivitas terakhir: {formatDateTime(session.last_activity)}
                  </div>
                  {session.device_info && (
                    <div className="text-xs text-gray-400 truncate">
                      {session.device_info.slice(0, 50)}...
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={<User className="w-8 h-8" />}
            title="Tidak ada user online"
            description="Semua user sedang offline"
          />
        </Card>
      )}
    </div>
  );
}
