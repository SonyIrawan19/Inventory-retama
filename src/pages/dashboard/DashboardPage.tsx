import {
  Package,
  Users,
  TruckIcon,
  Archive,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Clock,
  Activity,
  Wrench,
  DollarSign,
  CalendarClock,
  Replace,
  Disc,
  Droplet,
  Filter as FilterIcon,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, Badge, Loading } from '../../components/ui';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import {
  useDashboardStats,
  useSuspiciousActivities,
  useAuth,
  useFleetDashboardStats,
  useMaintenanceReminders,
  useLowStockSpareparts,
  useSparepartCategoryStats,
  useStockMovementChart,
  useExpenseChart,
  useSparepartUsageChart,
  useUpcomingServiceSchedules,
  useSparepartReplacementHistory,
  useMaintenanceRecords,
} from '../../hooks';
import { formatCurrency, formatDate } from '../../lib/utils';
import { clsx } from 'clsx';

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  change?: number;
  changeLabel?: string;
  color: 'blue' | 'green' | 'yellow' | 'red' | 'purple';
}

const colorStyles = {
  blue: 'bg-blue-50 dark:bg-blue-900/20 text-blue-600',
  green: 'bg-green-50 dark:bg-green-900/20 text-green-600',
  yellow: 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-600',
  red: 'bg-red-50 dark:bg-red-900/20 text-red-600',
  purple: 'bg-purple-50 dark:bg-purple-900/20 text-purple-600',
};

function StatCard({ title, value, icon, change, changeLabel, color }: StatCardProps) {
  return (
    <Card className="relative overflow-hidden">
      <CardContent>
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">{title}</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-1">{value}</p>
            {change !== undefined && (
              <div className="flex items-center gap-1 mt-2">
                {change >= 0 ? (
                  <TrendingUp className="w-4 h-4 text-green-500" />
                ) : (
                  <TrendingDown className="w-4 h-4 text-red-500" />
                )}
                <span
                  className={clsx(
                    'text-sm font-medium',
                    change >= 0 ? 'text-green-600' : 'text-red-600'
                  )}
                >
                  {change >= 0 ? '+' : ''}{change}%
                </span>
                {changeLabel && (
                  <span className="text-sm text-gray-500 dark:text-gray-400 ml-1">
                    {changeLabel}
                  </span>
                )}
              </div>
            )}
          </div>
          <div className={clsx('p-3 rounded-xl', colorStyles[color])}>{icon}</div>
        </div>
      </CardContent>
    </Card>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const { data: stats, isLoading: statsLoading } = useDashboardStats();

  const { data: suspicious } = useSuspiciousActivities();

  const { data: fleetStats } = useFleetDashboardStats();
  const { data: reminders } = useMaintenanceReminders();
  const { data: lowStock } = useLowStockSpareparts();
  const { data: categoryStats } = useSparepartCategoryStats();
  const { data: stockMovement } = useStockMovementChart();
  const { data: expenseChart } = useExpenseChart();
  const { data: usageChart } = useSparepartUsageChart();
  const { data: upcomingServices } = useUpcomingServiceSchedules(7);
  const { data: replacements } = useSparepartReplacementHistory();
  const { data: allMaintenance } = useMaintenanceRecords();

  if (statsLoading) {
    return <Loading text="Memuat dashboard..." />;
  }

  const isOwner = user?.role === 'owner';

  const overdueReminders = reminders?.filter((r) => r.status === 'overdue') || [];
  const dueReminders = reminders?.filter((r) => r.status === 'due') || [];
  const upcomingReminders = reminders?.filter((r) => r.status === 'upcoming').slice(0, 5) || [];

  // Most maintained vehicle
  const vehicleMaintenanceCount: Record<string, number> = {};
  (allMaintenance || []).forEach((m) => {
    const key = m.vehicle?.police_number || 'Unknown';
    vehicleMaintenanceCount[key] = (vehicleMaintenanceCount[key] || 0) + 1;
  });
  const mostMaintainedVehicles = Object.entries(vehicleMaintenanceCount)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5);

  // Frequently replaced spareparts
  const replacementCount: Record<string, number> = {};
  (replacements || []).forEach((r) => {
    const name = r.new_sparepart?.name || 'Unknown';
    replacementCount[name] = (replacementCount[name] || 0) + 1;
  });
  const frequentlyReplaced = Object.entries(replacementCount)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5);

  const tooltipStyle = {
    backgroundColor: '#1F2937',
    border: 'none',
    borderRadius: '8px',
    color: '#F9FAFB',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Dashboard</h1>
          <p className="text-gray-500 dark:text-gray-400">
            Selamat datang kembali, {user?.full_name}
          </p>
        </div>
        <div className="text-right">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {new Date().toLocaleDateString('id-ID', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </p>
        </div>
      </div>

      {/* Row 1: Inventory stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          title="Total Barang"
          value={stats?.total_spareparts || 0}
          icon={<Package className="w-6 h-6" />}
          color="blue"
        />
        <StatCard
          title="Total Supplier"
          value={stats?.total_suppliers || 0}
          icon={<TruckIcon className="w-6 h-6" />}
          color="green"
        />
        <StatCard
          title="Total Kendaraan"
          value={fleetStats?.total_vehicles || 0}
          icon={<TruckIcon className="w-6 h-6" />}
          color="purple"
        />
        <StatCard
          title="Total Sopir"
          value={fleetStats?.total_drivers || 0}
          icon={<Users className="w-6 h-6" />}
          color="blue"
        />
      </div>

      {/* Row 2: Transaction stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          title="Barang Masuk Hari Ini"
          value={stats?.stock_in_today || 0}
          icon={<TrendingUp className="w-6 h-6" />}
          color="green"
        />
        <StatCard
          title="Barang Keluar Hari Ini"
          value={stats?.stock_out_today || 0}
          icon={<TrendingDown className="w-6 h-6" />}
          color="yellow"
        />
        <StatCard
          title="Total Stok"
          value={stats?.total_stock?.toLocaleString() || 0}
          icon={<Archive className="w-6 h-6" />}
          color="blue"
        />
        <StatCard
          title="Nilai Inventaris"
          value={formatCurrency(stats?.inventory_value || 0)}
          icon={<TrendingUp className="w-6 h-6" />}
          color="green"
        />
      </div>

      {/* Row 3: Expenses & Maintenance */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          title="Pengeluaran Hari Ini"
          value={formatCurrency(fleetStats?.expense_today || 0)}
          icon={<DollarSign className="w-6 h-6" />}
          color="red"
        />
        <StatCard
          title="Pengeluaran Bulan Ini"
          value={formatCurrency(fleetStats?.expense_this_month || 0)}
          icon={<DollarSign className="w-6 h-6" />}
          color="red"
        />
        <StatCard
          title="Kendaraan Harus Maintenance"
          value={fleetStats?.vehicles_needing_maintenance || 0}
          icon={<Wrench className="w-6 h-6" />}
          color="yellow"
        />
        <StatCard
          title="Total Reminder Maintenance"
          value={(overdueReminders.length + dueReminders.length) || 0}
          icon={<CalendarClock className="w-6 h-6" />}
          color="red"
        />
      </div>

      {/* Row 4: System stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          title="Stok Minimum"
          value={stats?.low_stock_count || 0}
          icon={<AlertTriangle className="w-6 h-6" />}
          color="red"
        />
        <StatCard
          title="Barang Keluar Hari Ini"
          value={stats?.stock_out_today || 0}
          icon={<Clock className="w-6 h-6" />}
          color="yellow"
        />
        {isOwner && (
          <StatCard
            title="User Online"
            value={stats?.users_online || 0}
            icon={<Activity className="w-6 h-6" />}
            color="blue"
          />
        )}
        {isOwner && (
          <StatCard
            title="Aktivitas Mencurigakan"
            value={stats?.suspicious_activities || 0}
            icon={<AlertTriangle className="w-6 h-6" />}
            color="red"
          />
        )}
      </div>

      {/* Row 5: Sparepart Category Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          title="Total Ban"
          value={categoryStats?.ban || 0}
          icon={<Disc className="w-6 h-6" />}
          color="blue"
        />
        <StatCard
          title="Total Oli"
          value={categoryStats?.oli || 0}
          icon={<Droplet className="w-6 h-6" />}
          color="yellow"
        />
        <StatCard
          title="Total Filter"
          value={categoryStats?.filter || 0}
          icon={<FilterIcon className="w-6 h-6" />}
          color="green"
        />
        <StatCard
          title="Total Sparepart Lain"
          value={categoryStats?.lainnya || 0}
          icon={<Package className="w-6 h-6" />}
          color="gray"
        />
      </div>

      {/* Charts Row 1: Stock Movement & Sparepart Usage */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Grafik Barang Masuk & Keluar</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stockMovement || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.1} />
                  <XAxis dataKey="month" tick={{ fill: '#6B7280', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#6B7280', fontSize: 12 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend />
                  <Bar dataKey="masuk" fill="#10B981" name="Masuk" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="keluar" fill="#F59E0B" name="Keluar" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Grafik Penggunaan Sparepart</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              {usageChart && usageChart.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={usageChart}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {usageChart.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-gray-500 text-sm">
                  Belum ada data penggunaan sparepart
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 2: Expenses */}
      <Card>
        <CardHeader>
          <CardTitle>Grafik Pengeluaran</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={expenseChart || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.1} />
                <XAxis dataKey="month" tick={{ fill: '#6B7280', fontSize: 12 }} />
                <YAxis tick={{ fill: '#6B7280', fontSize: 12 }} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v) => formatCurrency(Number(v))} />
                <Legend />
                <Bar dataKey="truck" fill="#3B82F6" name="Per Truck" radius={[4, 4, 0, 0]} />
                <Bar dataKey="operasional" fill="#EF4444" name="Operasional" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Reminder & Low Stock Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Reminder Servis */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarClock className="w-5 h-5 text-yellow-500" />
              List Reminder Servis
            </CardTitle>
          </CardHeader>
          <CardContent>
            {overdueReminders.length === 0 && dueReminders.length === 0 && upcomingReminders.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-8">
                Tidak ada reminder maintenance
              </p>
            ) : (
              <div className="space-y-3">
                {overdueReminders.slice(0, 4).map((r, i) => (
                  <div
                    key={`ov-${i}`}
                    className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/10 rounded-lg border border-red-200 dark:border-red-800"
                  >
                    <div>
                      <p className="font-medium text-gray-900 dark:text-gray-100">
                        {r.police_number} - {r.driver_name || 'Tanpa Sopir'}
                      </p>
                      <p className="text-xs text-gray-500 capitalize">{r.type.replace('_', ' ')}</p>
                    </div>
                    <Badge variant="danger">Terlambat</Badge>
                  </div>
                ))}
                {dueReminders.slice(0, 3).map((r, i) => (
                  <div
                    key={`due-${i}`}
                    className="flex items-center justify-between p-3 bg-yellow-50 dark:bg-yellow-900/10 rounded-lg border border-yellow-200 dark:border-yellow-800"
                  >
                    <div>
                      <p className="font-medium text-gray-900 dark:text-gray-100">
                        {r.police_number} - {r.driver_name || 'Tanpa Sopir'}
                      </p>
                      <p className="text-xs text-gray-500 capitalize">{r.type.replace('_', ' ')}</p>
                    </div>
                    <Badge variant="warning">Jatuh Tempo</Badge>
                  </div>
                ))}
                {upcomingReminders.slice(0, 3).map((r, i) => (
                  <div
                    key={`up-${i}`}
                    className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-900/10 rounded-lg border border-blue-200 dark:border-blue-800"
                  >
                    <div>
                      <p className="font-medium text-gray-900 dark:text-gray-100">
                        {r.police_number} - {r.driver_name || 'Tanpa Sopir'}
                      </p>
                      <p className="text-xs text-gray-500 capitalize">
                        {r.type.replace('_', ' ')} - {r.next_due_date ? formatDate(r.next_due_date) : '-'}
                      </p>
                    </div>
                    <Badge variant="info">Akan Jatuh Tempo</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Low Stock */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-500" />
              List Barang Hampir Habis
            </CardTitle>
          </CardHeader>
          <CardContent>
            {lowStock && lowStock.length > 0 ? (
              <div className="space-y-3">
                {lowStock.slice(0, 6).map((s: any) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg"
                  >
                    <div>
                      <p className="font-medium text-gray-900 dark:text-gray-100">{s.name}</p>
                      <p className="text-xs text-gray-500">{s.code} - {s.sparepart_type?.name || '-'}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-red-600">
                        {s.current_stock} {s.unit}
                      </p>
                      <p className="text-xs text-gray-500">Min: {s.min_stock}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500 text-center py-8">
                Tidak ada barang dengan stok menipis
              </p>
            )}
          </CardContent>
        </Card>
      </div>


      {/* Operational Insights: Upcoming Services, Most Maintained, Frequently Replaced */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upcoming Service Schedules */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarClock className="w-5 h-5 text-orange-500" />
              Jadwal Service Terdekat
            </CardTitle>
          </CardHeader>
          <CardContent>
            {upcomingServices && upcomingServices.length > 0 ? (
              <div className="space-y-3">
                {upcomingServices.slice(0, 5).map((s) => {
                  const days = Math.ceil((new Date(s.next_service_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
                  return (
                    <div key={s.id} className="flex items-center justify-between p-3 bg-orange-50 dark:bg-orange-900/10 rounded-lg border border-orange-200 dark:border-orange-800">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-gray-100">{s.vehicle?.police_number || '-'}</p>
                        <p className="text-xs text-gray-500">{s.service_type} - {formatDate(s.next_service_date)}</p>
                      </div>
                      <Badge variant={days < 0 ? 'danger' : days <= 3 ? 'warning' : 'info'}>
                        {days < 0 ? `Terlambat ${Math.abs(days)}h` : `${days}h lagi`}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-gray-500 text-center py-8">Tidak ada jadwal service terdekat</p>
            )}
          </CardContent>
        </Card>

        {/* Most Maintained Vehicles */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wrench className="w-5 h-5 text-blue-500" />
              Kendaraan Paling Sering Maintenance
            </CardTitle>
          </CardHeader>
          <CardContent>
            {mostMaintainedVehicles.length > 0 ? (
              <div className="space-y-3">
                {mostMaintainedVehicles.map(([name, count], i) => (
                  <div key={name} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-mono text-gray-400">#{i + 1}</span>
                      <p className="font-medium text-gray-900 dark:text-gray-100">{name}</p>
                    </div>
                    <Badge variant="info">{count}x</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500 text-center py-8">Belum ada data maintenance</p>
            )}
          </CardContent>
        </Card>

        {/* Frequently Replaced Spareparts */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Replace className="w-5 h-5 text-green-500" />
              Sparepart Paling Sering Diganti
            </CardTitle>
          </CardHeader>
          <CardContent>
            {frequentlyReplaced.length > 0 ? (
              <div className="space-y-3">
                {frequentlyReplaced.map(([name, count], i) => (
                  <div key={name} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-mono text-gray-400">#{i + 1}</span>
                      <p className="font-medium text-gray-900 dark:text-gray-100">{name}</p>
                    </div>
                    <Badge variant="success">{count}x</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500 text-center py-8">Belum ada data penggantian</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Suspicious Activities (Owner Only) */}
      {isOwner && suspicious && suspicious.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-500" />
              Aktivitas Mencurigakan
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {suspicious.slice(0, 5).map((activity) => (
                <div
                  key={activity.id}
                  className="flex items-start justify-between p-4 bg-red-50 dark:bg-red-900/10 rounded-lg border border-red-200 dark:border-red-800"
                >
                  <div>
                    <p className="font-medium text-gray-900 dark:text-gray-100">
                      {activity.activity_type}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {activity.description}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                      {activity.user?.full_name} -{' '}
                      {new Date(activity.created_at).toLocaleString('id-ID')}
                    </p>
                  </div>
                  <Badge
                    variant={activity.severity === 'high' ? 'danger' : 'warning'}
                  >
                    {activity.severity}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
