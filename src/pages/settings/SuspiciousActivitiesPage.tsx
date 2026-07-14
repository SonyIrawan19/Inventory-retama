import { useState } from 'react';
import { AlertTriangle, User, Calendar, CheckCircle, Filter } from 'lucide-react';
import {
  Card,
  CardContent,
  Button,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  Badge,
  Loading,
  EmptyState,
  Modal,
  Alert,
} from '../../components/ui';
import { useSuspiciousActivities, useUpdateSuspicious, useAuth } from '../../hooks';
import { formatDateTime } from '../../lib/utils';
import { supabase } from '../../lib/supabase';

export function SuspiciousActivitiesPage() {
  const [selectedActivity, setSelectedActivity] = useState<string | null>(null);
  const { user } = useAuth();

  const { data: activities, isLoading } = useSuspiciousActivities();

  const handleResolve = async (id: string) => {
    await supabase
      .from('suspicious_activities')
      .update({
        is_resolved: true,
        resolved_by: user?.id,
        resolved_at: new Date().toISOString(),
      })
      .eq('id', id);
    setSelectedActivity(null);
  };

  if (isLoading) {
    return <Loading text="Memuat aktivitas mencurigakan..." />;
  }

  const unresolvedCount = activities?.filter((a) => !a.is_resolved).length || 0;
  const highSeverityCount = activities?.filter((a) => a.severity === 'high' && !a.is_resolved).length || 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            Aktivitas Mencurigakan
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            Deteksi otomatis aktivitas yang tidak wajar
          </p>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/20">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Belum Ditangani</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {unresolvedCount}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-lg bg-yellow-50 dark:bg-yellow-900/20">
                <AlertTriangle className="w-6 h-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Severity Tinggi</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {highSeverityCount}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-lg bg-green-50 dark:bg-green-900/20">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Sudah Ditangani</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {activities?.filter((a) => a.is_resolved).length || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* List */}
      {activities && activities.length > 0 ? (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Waktu</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Jenis Aktivitas</TableHead>
                <TableHead>Deskripsi</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead>Status</TableHead>
                <TableHead align="center">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {activities.map((activity) => (
                <TableRow key={activity.id}>
                  <TableCell>
                    <span className="text-sm">{formatDateTime(activity.created_at)}</span>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-gray-400 flex items-center justify-center text-white text-xs font-medium">
                        {activity.user?.full_name?.charAt(0) || '?'}
                      </div>
                      <span className="font-medium text-sm">
                        {activity.user?.full_name || 'Unknown'}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="font-mono text-sm">{activity.activity_type}</span>
                  </TableCell>
                  <TableCell>
                    <p className="text-sm text-gray-600 dark:text-gray-400 max-w-xs truncate">
                      {activity.description}
                    </p>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        activity.severity === 'high'
                          ? 'danger'
                          : activity.severity === 'medium'
                          ? 'warning'
                          : 'default'
                      }
                    >
                      {activity.severity.toUpperCase()}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={activity.is_resolved ? 'success' : 'warning'}>
                      {activity.is_resolved ? 'Selesai' : 'Pending'}
                    </Badge>
                  </TableCell>
                  <TableCell align="center">
                    {!activity.is_resolved && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedActivity(activity.id)}
                      >
                        <CheckCircle className="w-4 h-4 mr-1" />
                        Resolve
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      ) : (
        <Card>
          <EmptyState
            icon={<CheckCircle className="w-8 h-8" />}
            title="Tidak ada aktivitas mencurigakan"
            description="Semua aktivitas terlihat normal"
          />
        </Card>
      )}

      {/* Resolve Confirmation */}
      <Modal
        isOpen={!!selectedActivity}
        onClose={() => setSelectedActivity(null)}
        title="Tandai Sebagai Selesai"
        size="sm"
      >
        <div className="space-y-4">
          <Alert variant="info">
            Aktivitas ini akan ditandai sebagai sudah ditangani.
          </Alert>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setSelectedActivity(null)}>
              Batal
            </Button>
            <Button onClick={() => selectedActivity && handleResolve(selectedActivity)}>
              Konfirmasi
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
