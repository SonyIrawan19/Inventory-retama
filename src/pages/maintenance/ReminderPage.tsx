import { useState } from 'react';
import { Save, Bell, AlertTriangle, Clock, CalendarClock, Settings, CheckCircle, CalendarDays } from 'lucide-react';
import {
  Card,
  CardContent,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  Button,
  Input,
  Modal,
  Badge,
  Loading,
  EmptyState,
} from '../../components/ui';
import {
  useMaintenanceReminders,
  useMaintenanceIntervals,
  useUpdateMaintenanceInterval,
} from '../../hooks';
import { formatDate } from '../../lib/utils';
import { clsx } from 'clsx';
import type { MaintenanceType } from '../../types/database';

const TYPE_LABELS: Record<MaintenanceType, string> = {
  oli_mesin: 'Oli Mesin',
  oli_gardan: 'Oli Gardan',
  oli_persneleng: 'Oli Persneleng',
  filter: 'Filter',
};

const statusConfig = {
  overdue: { variant: 'danger' as const, label: 'Terlambat', icon: AlertTriangle },
  due: { variant: 'warning' as const, label: 'Jatuh Tempo', icon: Clock },
  upcoming: { variant: 'info' as const, label: 'Akan Jatuh Tempo', icon: CalendarClock },
  never: { variant: 'default' as const, label: 'Belum Pernah', icon: Bell },
};

export function ReminderPage() {
  const [filterStatus, setFilterStatus] = useState('');
  const [filterType, setFilterType] = useState('');
  const [showSettings, setShowSettings] = useState(false);

  const { data: reminders, isLoading } = useMaintenanceReminders();
  const { data: intervals } = useMaintenanceIntervals();

  const filtered = reminders?.filter((r) => {
    const matchStatus = !filterStatus || r.status === filterStatus;
    const matchType = !filterType || r.type === filterType;
    return matchStatus && matchType;
  });

  const overdueCount = reminders?.filter((r) => r.status === 'overdue').length || 0;
  const dueCount = reminders?.filter((r) => r.status === 'due').length || 0;
  const upcomingCount = reminders?.filter((r) => r.status === 'upcoming').length || 0;

  const today = new Date();
  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - today.getDay());
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6);

  const maintenanceToday = reminders?.filter((r) => {
    if (!r.next_due_date) return false;
    const d = new Date(r.next_due_date);
    return d.toDateString() === today.toDateString();
  }).length || 0;

  const maintenanceThisWeek = reminders?.filter((r) => {
    if (!r.next_due_date) return false;
    const d = new Date(r.next_due_date);
    return d >= startOfWeek && d <= endOfWeek;
  }).length || 0;

  const safeCount = reminders?.filter((r) => r.status === 'never' || (!r.next_due_date)).length || 0;

  if (isLoading) {
    return <Loading text="Memuat data reminder..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            Reminder Maintenance
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            Pantau jadwal maintenance kendaraan
          </p>
        </div>
        <Button variant="outline" onClick={() => setShowSettings(true)}>
          <Settings className="w-4 h-4 mr-2" />
          Atur Interval
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20">
                <CalendarDays className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Hari Ini</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{maintenanceToday}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-lg bg-green-50 dark:bg-green-900/20">
                <CalendarClock className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Minggu Ini</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{maintenanceThisWeek}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/20">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Terlambat</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{overdueCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-lg bg-yellow-50 dark:bg-yellow-900/20">
                <Clock className="w-6 h-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Mendekati</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{dueCount + upcomingCount}</p>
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
                <p className="text-sm text-gray-500 dark:text-gray-400">Aman</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{safeCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 flex gap-2 flex-wrap">
              {['overdue', 'due', 'upcoming', 'never'].map((st) => {
                const cfg = statusConfig[st as keyof typeof statusConfig];
                return (
                  <button
                    key={st}
                    onClick={() => setFilterStatus(filterStatus === st ? '' : st)}
                    className={clsx(
                      'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors border',
                      filterStatus === st
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                    )}
                  >
                    {cfg.label}
                  </button>
                );
              })}
            </div>
            <div className="md:w-56">
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Semua Jenis</option>
                {Object.entries(TYPE_LABELS).map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {filtered && filtered.length > 0 ? (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nomor Polisi</TableHead>
                <TableHead>Sopir</TableHead>
                <TableHead>Jenis Truck</TableHead>
                <TableHead>Jenis Maintenance</TableHead>
                <TableHead>Maintenance Terakhir</TableHead>
                <TableHead>Jatuh Tempo Berikutnya</TableHead>
                <TableHead>Interval</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((r, i) => {
                const cfg = statusConfig[r.status as keyof typeof statusConfig];
                const Icon = cfg.icon;
                return (
                  <TableRow key={i}>
                    <TableCell>
                      <span className="font-mono font-medium">{r.police_number}</span>
                    </TableCell>
                    <TableCell>{r.driver_name || '-'}</TableCell>
                    <TableCell>
                      <Badge variant="info">{r.truck_type_name || '-'}</Badge>
                    </TableCell>
                    <TableCell>{TYPE_LABELS[r.type as MaintenanceType]}</TableCell>
                    <TableCell>
                      {r.last_maintenance_date ? formatDate(r.last_maintenance_date) : '-'}
                    </TableCell>
                    <TableCell>
                      {r.next_due_date ? (
                        <span
                          className={clsx(
                            r.status === 'overdue' && 'text-red-600 font-semibold',
                            r.status === 'due' && 'text-yellow-600 font-semibold'
                          )}
                        >
                          {formatDate(r.next_due_date)}
                        </span>
                      ) : (
                        '-'
                      )}
                    </TableCell>
                    <TableCell>{r.interval_days} hari</TableCell>
                    <TableCell>
                      <Badge variant={cfg.variant}>
                        <Icon className="w-3 h-3 mr-1 inline" />
                        {cfg.label}
                      </Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      ) : (
        <EmptyState
          icon={<Bell className="w-8 h-8" />}
          title="Tidak ada reminder"
          description="Belum ada data reminder maintenance"
        />
      )}

      {showSettings && intervals && (
        <IntervalSettingsModal
          intervals={intervals}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}

function IntervalSettingsModal({
  intervals,
  onClose,
}: {
  intervals: { id: string; type: MaintenanceType; interval_days: number }[];
  onClose: () => void;
}) {
  const updateMutation = useUpdateMaintenanceInterval();
  const [values, setValues] = useState<Record<string, number>>(
    intervals.reduce((acc, i) => ({ ...acc, [i.id]: i.interval_days }), {})
  );

  const handleSave = async () => {
    for (const interval of intervals) {
      if (values[interval.id] !== interval.interval_days) {
        await updateMutation.mutateAsync({ id: interval.id, interval_days: values[interval.id] });
      }
    }
    onClose();
  };

  return (
    <Modal isOpen={true} onClose={onClose} title="Atur Interval Reminder" size="md">
      <div className="space-y-4">
        {intervals.map((interval) => (
          <div key={interval.id} className="flex items-center justify-between gap-4">
            <span className="font-medium">{TYPE_LABELS[interval.type]}</span>
            <div className="flex items-center gap-2 w-48">
              <Input
                type="number"
                min={1}
                value={values[interval.id]}
                onChange={(e) =>
                  setValues({ ...values, [interval.id]: Number(e.target.value) })
                }
              />
              <span className="text-sm text-gray-500 whitespace-nowrap">hari</span>
            </div>
          </div>
        ))}

        <div className="flex justify-end gap-2 pt-4">
          <Button variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button onClick={handleSave} isLoading={updateMutation.isPending}>
            <Save className="w-4 h-4 mr-2" />
            Simpan Interval
          </Button>
        </div>
      </div>
    </Modal>
  );
}
