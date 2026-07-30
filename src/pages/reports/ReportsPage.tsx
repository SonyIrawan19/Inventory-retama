import { useState, useMemo } from 'react';
import {
  Download,
  Package,
  TruckIcon,
  Wrench,
  DollarSign,
  Building2,
  Calendar,
  Users,
  ShieldCheck,
  Activity,
  UserCheck,
  Printer,
  Filter,
} from 'lucide-react';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Button,
  Input,
  Select,
  Badge,
} from '../../components/ui';
import {
  useSpareparts,
  useSuppliers,
  useStockIn,
  useStockOut,
  useVehicles,
  useDrivers,
  useMaintenanceRecords,
  useExpensesTruck,
  useExpensesOperational,
  useMonthlyRecap,
  useAuditLogs,
  useOnlineUsers,
  useUsers,
} from '../../hooks';
import { useAuthStore } from '../../stores/authStore';
import { formatCurrency, formatDate, getRoleLabel } from '../../lib/utils';
import { exportToExcelWithHeader, exportToCSVWithHeader } from '../../lib/exportUtils';

/* ── Types ─────────────────────────────────────────────────── */

type ReportCategory = 'master' | 'transaksi' | 'monitoring';

type ReportType =
  | 'spareparts'
  | 'ban'
  | 'oli'
  | 'filter'
  | 'suppliers'
  | 'vehicles'
  | 'drivers'
  | 'stock-opname' // <- tambahkan ini
  | 'stock-in'
  | 'stock-out'
  | 'maintenance'
  | 'expenses-truck'
  | 'expenses-operational'
  | 'audit-trail'
  | 'online-users'
  | 'user-activities'
  | 'monthly-recap';

type PeriodMode = 'harian' | 'mingguan' | 'bulanan' | 'tahunan' | 'rentang-bulan' | 'custom';

interface ReportOption {
  value: ReportType;
  label: string;
  category: ReportCategory;
  icon: React.ReactNode;
}

const REPORT_OPTIONS: ReportOption[] = [
  // Master
  { value: 'spareparts',            label: 'Data Sparepart',          category: 'master',    icon: <Package className="w-4 h-4" /> },
  { value: 'ban',                   label: 'Data Ban',                category: 'master',    icon: <Package className="w-4 h-4" /> },
  { value: 'oli',                   label: 'Data Oli',                category: 'master',    icon: <Package className="w-4 h-4" /> },
  { value: 'filter',                label: 'Data Filter',             category: 'master',    icon: <Package className="w-4 h-4" /> },
  { value: 'suppliers',             label: 'Data Supplier',           category: 'master',    icon: <TruckIcon className="w-4 h-4" /> },
  { value: 'vehicles',              label: 'Data Kendaraan',          category: 'master',    icon: <TruckIcon className="w-4 h-4" /> },
  { value: 'drivers',               label: 'Data Sopir',              category: 'master',    icon: <Users className="w-4 h-4" /> },

  // Tambahkan ini
  { value: 'stock-opname',          label: 'Stok Opname',             category: 'master',    icon: <Printer className="w-4 h-4" /> },

  // Transaksi
  { value: 'stock-in',              label: 'Barang Masuk',            category: 'transaksi', icon: <Package className="w-4 h-4" /> },
  { value: 'stock-out',             label: 'Barang Keluar',           category: 'transaksi', icon: <Package className="w-4 h-4" /> },
  { value: 'maintenance',           label: 'Maintenance',             category: 'transaksi', icon: <Wrench className="w-4 h-4" /> },
  { value: 'expenses-truck',        label: 'Pengeluaran Truck',       category: 'transaksi', icon: <DollarSign className="w-4 h-4" /> },
  { value: 'expenses-operational',  label: 'Pengeluaran Operasional', category: 'transaksi', icon: <Building2 className="w-4 h-4" /> },
  { value: 'monthly-recap',         label: 'Rekap Bulanan',           category: 'transaksi', icon: <Calendar className="w-4 h-4" /> },

  // Monitoring
  { value: 'audit-trail',           label: 'Audit Trail',             category: 'monitoring', icon: <ShieldCheck className="w-4 h-4" /> },
  { value: 'online-users',          label: 'User Online',             category: 'monitoring', icon: <UserCheck className="w-4 h-4" /> },
  { value: 'user-activities',       label: 'Aktivitas User',          category: 'monitoring', icon: <Activity className="w-4 h-4" /> },
];

const MONTH_NAMES = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];

const currentYear = new Date().getFullYear();
const YEAR_OPTIONS = Array.from({ length: 10 }, (_, i) => currentYear - i);

/* ── Date helpers ───────────────────────────────────────────── */

function isoDate(d: Date) {
  return d.toISOString().split('T')[0];
}

function getDateRange(
  mode: PeriodMode,
  opts: {
    customStart: string; customEnd: string;
    month: number; year: number;
    rangeStartMonth: number; rangeStartYear: number;
    rangeEndMonth: number;   rangeEndYear: number;
  },
): { start: string; end: string } {
  const now = new Date();
  if (mode === 'harian')        return { start: isoDate(now), end: isoDate(now) };
  if (mode === 'mingguan') {
    const s = new Date(now); s.setDate(now.getDate() - now.getDay());
    const e = new Date(s);   e.setDate(s.getDate() + 6);
    return { start: isoDate(s), end: isoDate(e) };
  }
  if (mode === 'bulanan') {
    const s = new Date(opts.year, opts.month - 1, 1);
    const e = new Date(opts.year, opts.month, 0);
    return { start: isoDate(s), end: isoDate(e) };
  }
  if (mode === 'tahunan') {
    return { start: `${opts.year}-01-01`, end: `${opts.year}-12-31` };
  }
  if (mode === 'rentang-bulan') {
    const s = new Date(opts.rangeStartYear, opts.rangeStartMonth - 1, 1);
    const e = new Date(opts.rangeEndYear,   opts.rangeEndMonth,       0);
    return { start: isoDate(s), end: isoDate(e) };
  }
  // custom
  return { start: opts.customStart, end: opts.customEnd };
}

function buildPeriodeLabel(
  mode: PeriodMode,
  opts: {
    customStart: string; customEnd: string;
    month: number; year: number;
    rangeStartMonth: number; rangeStartYear: number;
    rangeEndMonth: number;   rangeEndYear: number;
  },
): string {
  if (mode === 'harian')        return `Harian — ${formatDate(isoDate(new Date()))}`;
  if (mode === 'mingguan')      return 'Mingguan (pekan ini)';
  if (mode === 'bulanan')       return `${MONTH_NAMES[opts.month - 1]} ${opts.year}`;
  if (mode === 'tahunan')       return `Tahun ${opts.year}`;
  if (mode === 'rentang-bulan') return `${MONTH_NAMES[opts.rangeStartMonth - 1]} ${opts.rangeStartYear} — ${MONTH_NAMES[opts.rangeEndMonth - 1]} ${opts.rangeEndYear}`;
  if (opts.customStart && opts.customEnd) return `${opts.customStart} s/d ${opts.customEnd}`;
  return 'Semua Periode';
}

/* ── Component ──────────────────────────────────────────────── */

export function ReportsPage() {
  const user   = useAuthStore((s) => s.user);
  const role   = user?.role;

  /* report selection */
  const [reportType, setReportType] = useState<ReportType>('spareparts');

  /* period controls */
  const [mode, setMode]               = useState<PeriodMode>('bulanan');
  const now                           = new Date();
  const [month, setMonth]             = useState(now.getMonth() + 1);
  const [year,  setYear]              = useState(now.getFullYear());
  const [customStart, setCustomStart] = useState('');
  const [customEnd,   setCustomEnd]   = useState('');
  const [rsMonth, setRsMonth]         = useState(1);
  const [rsYear,  setRsYear]          = useState(now.getFullYear());
  const [reMonth, setReMonth]         = useState(now.getMonth() + 1);
  const [reYear,  setReYear]          = useState(now.getFullYear());

  /* extra filters */
  const [filterVehicle,  setFilterVehicle]  = useState('');
  const [filterSupplier, setFilterSupplier] = useState('');

  const dateOpts = { customStart, customEnd, month, year, rangeStartMonth: rsMonth, rangeStartYear: rsYear, rangeEndMonth: reMonth, rangeEndYear: reYear };
  const { start, end } = useMemo(() => getDateRange(mode, dateOpts), [mode, month, year, customStart, customEnd, rsMonth, rsYear, reMonth, reYear]);
  const periodeLabel    = useMemo(() => buildPeriodeLabel(mode, dateOpts), [mode, month, year, customStart, customEnd, rsMonth, rsYear, reMonth, reYear]);

  /* data hooks — always fetch; we filter client-side for master reports */
  const { data: spareparts }         = useSpareparts();
  const { data: suppliers }          = useSuppliers();
  const { data: stockIn }            = useStockIn({ startDate: start || undefined, endDate: end || undefined, supplier: filterSupplier || undefined });
  const { data: stockOut }           = useStockOut({ startDate: start || undefined, endDate: end || undefined });
  const { data: vehicles }           = useVehicles();
  const { data: drivers }            = useDrivers();
  const { data: maintenance }        = useMaintenanceRecords({ startDate: start || undefined, endDate: end || undefined });
  const { data: expensesTruck }      = useExpensesTruck({ startDate: start || undefined, endDate: end || undefined });
  const { data: expensesOp }         = useExpensesOperational({ startDate: start || undefined, endDate: end || undefined });
  const { data: monthlyRecap }       = useMonthlyRecap(year);
  const { data: auditLogs }          = useAuditLogs({ startDate: start || undefined, endDate: end || undefined });
  const { data: onlineUsers }        = useOnlineUsers();
  const { data: users }              = useUsers();

  /* client-side date filter for master records (filter by created_at) */
  function inRange<T extends { created_at?: string }>(arr: T[] | undefined): T[] {
    if (!arr) return [];
    if (!start && !end) return arr;
    return arr.filter((r) => {
      if (!r.created_at) return true;
      const d = r.created_at.split('T')[0];
      if (start && d < start) return false;
      if (end   && d > end)   return false;
      return true;
    });
  }

  /* build report data */
  type ReportData = {
    headers: string[];
    rows: (string | number | null | undefined)[][];
    totalRow?: { label: string; values: (string | number)[] };
    summaryValue?: number;
    summaryLabel?: string;
  };

  const reportData = useMemo((): ReportData => {
    const sp  = inRange(spareparts);
    const sup = inRange(suppliers);
    const veh = inRange(vehicles);
    const drv = inRange(drivers as any[]);

    switch (reportType) {
      /* ── MASTER ── */
      case 'spareparts': {
        const total = sp.reduce((s, r) => s + r.current_stock * Number(r.buy_price), 0);
        return {
          headers: ['Kode','Nama','Kategori','Merk','Supplier','Harga Beli','Harga Jual','Stok','Min Stok','Satuan','Status','Nilai Stok'],
          rows: sp.map((s) => [
            s.code, s.name, s.category?.name||'-', s.brand||'-', s.supplier?.name||'-',
            Number(s.buy_price), Number(s.sell_price), s.current_stock, s.min_stock, s.unit,
            s.current_stock < s.min_stock ? 'Menipis' : 'Normal',
            s.current_stock * Number(s.buy_price),
          ]),
          totalRow: { label: 'Total Nilai Stok', values: Array(11).fill('').concat([total]) },
          summaryValue: total, summaryLabel: 'Total Nilai Stok',
        };
      }
      case 'ban': {
        const list = sp.filter(
  (s) =>
    s.sparepart_type?.name?.toLowerCase().includes('ban')
);
        return {
          headers: ['Kode','Nama','Merk','Ukuran','Jenis','DOT','Supplier','Harga Beli','Harga Jual','Stok','Masa Pakai (Bln)','Masa Pakai (KM)'],
          rows: list.map((s) => [
            s.code, s.name, s.brand||'-', s.ban_size||'-', s.ban_type||'-', (s as any).dot_code||'-',
            s.supplier?.name||'-', Number(s.buy_price), Number(s.sell_price), s.current_stock,
            (s as any).lifespan_months||'-', (s as any).lifespan_km||'-',
          ]),
          summaryValue: list.length, summaryLabel: 'Total Data Ban',
        };
      }
      case 'oli': {
        const list = sp.filter(
  (s) =>
    s.sparepart_type?.name?.toLowerCase().includes('oli')
);
        return {
          headers: ['Kode','Nama','Merk','SAE','Volume','Supplier','Harga Beli','Harga Jual','Stok','Satuan'],
          rows: list.map((s) => [
            s.code, s.name, s.brand||'-', s.oli_sae||'-', s.oli_volume||'-',
            s.supplier?.name||'-', Number(s.buy_price), Number(s.sell_price), s.current_stock, s.unit,
          ]),
          summaryValue: list.length, summaryLabel: 'Total Data Oli',
        };
      }
      case 'filter': {
        const list = sp.filter(
  (s) =>
    s.sparepart_type?.name?.toLowerCase().includes('filter')
);
        return {
          headers: ['Kode','Nama','Merk','Part Number','Supplier','Harga Beli','Harga Jual','Stok','Satuan'],
          rows: list.map((s) => [
            s.code, s.name, s.brand||'-', s.filter_part_number||'-',
            s.supplier?.name||'-', Number(s.buy_price), Number(s.sell_price), s.current_stock, s.unit,
          ]),
          summaryValue: list.length, summaryLabel: 'Total Data Filter',
        };
      }
      case 'suppliers':
        return {
          headers: ['Nama','Contact Person','Telepon','Email','Alamat'],
          rows: sup.map((s) => [s.name, s.contact_person||'-', s.phone||'-', s.email||'-', s.address||'-']),
          summaryValue: sup.length, summaryLabel: 'Total Supplier',
        };
      case 'vehicles':
        return {
          headers: ['Nomor Polisi','Jenis Truck','Merk','Tahun','Sopir','Status','Catatan'],
          rows: veh.map((v) => [v.police_number, v.truck_type?.name||'-', (v as any).truck_brand||'-', (v as any).year||'-', v.driver?.name||'-', v.status, v.notes||'-']),
          summaryValue: veh.length, summaryLabel: 'Total Kendaraan',
        };
      case 'drivers':
        return {
          headers: ['Nama','Telepon','SIM','Status','Alamat'],
          rows: drv.map((d) => [d.name, d.phone||'-', d.license_number||'-', d.status||'Aktif', d.address||'-']),
          summaryValue: drv.length, summaryLabel: 'Total Sopir',
        };
      case 'stock-opname': {
  const total = sp.reduce((sum, item) => sum + item.current_stock, 0);

  return {
    headers: [
      'Kode',
      'Nama Sparepart',
      'Merk',
      'Supplier',
      'Stok Sistem',
      'Stok Fisik',
      'Selisih',
      'Keterangan',
      'Paraf',
    ],

    rows: sp.map((item) => [
      item.code,
      item.name,
      item.brand || '-',
      item.supplier?.name || '-',
      item.current_stock,
      '',
      '',
      '',
      '',
    ]),

    summaryValue: total,
    summaryLabel: 'Total Stok',
  };
}

      /* ── TRANSAKSI ── */
      case 'stock-in': {
        const total = (stockIn||[]).reduce((s, r) => s + r.quantity * Number(r.buy_price), 0);
        return {
          headers: ['Tanggal','Sparepart','Kode','Supplier','Jumlah','Harga Beli','Total','No Faktur'],
          rows: (stockIn||[]).map((s) => [
            formatDate(s.date), s.sparepart?.name||'-', s.sparepart?.code||'-', s.supplier?.name||'-',
            s.quantity, Number(s.buy_price), s.quantity * Number(s.buy_price), s.invoice_number||'-',
          ]),
          totalRow: { label: 'Total', values: ['','','','','','', total,''] },
          summaryValue: total, summaryLabel: 'Total Nilai Masuk',
        };
      }
      case 'stock-out': {
        const total = (stockOut || []).reduce(
          (s, r) => s + r.quantity * Number(r.sparepart?.sell_price || 0),
          0
        );

        return {
          headers: [
            'Tanggal',
            'Sparepart',
            'Kode',
            'Jumlah',
            'Pemohon',
            'No Polisi',
            'Supir',
            'Tujuan',
            'Keperluan',
            'Harga Jual',
            'Total',
          ],

          rows: (stockOut || []).map((s) => [
            formatDate(s.date),
            s.sparepart?.name || '-',
            s.sparepart?.code || '-',
            s.quantity,
            s.requester?.full_name || '-',
            s.vehicle?.police_number || '-',
            s.driver?.name || '-',
            s.destination || '-',
            s.purpose || '-',
            Number(s.sparepart?.sell_price || 0),
            s.quantity * Number(s.sparepart?.sell_price || 0),
          ]),

          totalRow: {
            label: 'Total',
            values: ['', '', '', '', '', '', '', '', '', '', total],
          },

          summaryValue: total,
          summaryLabel: 'Total Nilai Keluar',
        };
      }
      case 'maintenance': {
        const maintData = filterVehicle
          ? (maintenance||[]).filter((m: any) => m.vehicle_id === filterVehicle)
          : (maintenance||[]);
        const totalBiaya = maintData.reduce((s, m) => s + Number((m as any).cost||0), 0);
        return {
          headers: ['Nomor Nota','Tanggal','Jenis','Nomor Polisi','Sopir','KM','Teknisi','Biaya','Status','Sparepart','Qty'],
          rows: maintData.flatMap((m: any) => {
            const base = [m.invoice_number, formatDate(m.maintenance_date), m.type?.replace(/_/g,' '), m.vehicle?.police_number||'-', m.driver?.name||'-', m.kilometer||'-', m.technician||'-', Number(m.cost||0), m.status||'completed'];
            if (!m.items?.length) return [base.concat(['-','-'])];
            return m.items.map((it: any) => base.concat([it.sparepart?.name||'-', it.quantity]));
          }),
          totalRow: { label: 'Total Biaya', values: ['','','','','','','', totalBiaya,'','',''] },
          summaryValue: totalBiaya, summaryLabel: 'Total Biaya Maintenance',
        };
      }
      case 'expenses-truck': {
        const expData = filterVehicle
          ? (expensesTruck||[]).filter((e) => e.vehicle_id === filterVehicle)
          : (expensesTruck||[]);
        const total = expData.reduce((s, e) => s + Number(e.amount||0), 0);
        return {
          headers: ['Nomor Nota','Tanggal','Nomor Polisi','Sopir','Jenis Truck','Jenis Pengeluaran','Nominal','Keterangan'],
          rows: expData.map((e) => [
            e.invoice_number, formatDate(e.date), e.vehicle?.police_number||'-', e.driver?.name||'-',
            e.truck_type?.name||'-', e.expense_type, Number(e.amount), e.notes||'-',
          ]),
          totalRow: { label: 'Total', values: ['','','','','','', total,''] },
          summaryValue: total, summaryLabel: 'Total Pengeluaran Truck',
        };
      }
      case 'expenses-operational': {
        const total = (expensesOp||[]).reduce((s, e) => s + Number(e.amount||0), 0);
        return {
          headers: ['Nomor Nota','Tanggal','Kategori','Nominal','Keterangan'],
          rows: (expensesOp||[]).map((e) => [e.invoice_number, formatDate(e.date), e.category, Number(e.amount), e.notes||'-']),
          totalRow: { label: 'Total', values: ['','','', total,''] },
          summaryValue: total, summaryLabel: 'Total Pengeluaran Operasional',
        };
      }
      case 'monthly-recap': {
        const totExp = (monthlyRecap||[]).reduce((s, m) => s + Number(m.total_expense), 0);
        return {
          headers: ['Bulan','Pengeluaran Truck','Pengeluaran Operasional','Total Pengeluaran','Barang Masuk (qty)','Barang Keluar (qty)'],
          rows: (monthlyRecap||[]).map((m) => [m.month, Number(m.expense_truck), Number(m.expense_operational), Number(m.total_expense), m.stock_in_qty, m.stock_out_qty]),
          totalRow: {
            label: 'Total',
            values: [
              '',
              (monthlyRecap||[]).reduce((s,m)=>s+Number(m.expense_truck),0),
              (monthlyRecap||[]).reduce((s,m)=>s+Number(m.expense_operational),0),
              totExp,'','',
            ],
          },
          summaryValue: totExp, summaryLabel: 'Total Pengeluaran Tahun Ini',
        };
      }

      /* ── MONITORING ── */
      case 'audit-trail':
        return {
          headers: ['Waktu','User','Aksi','Tabel','Detail'],
          rows: (auditLogs||[]).map((a: any) => [formatDate(a.created_at), a.user?.full_name||'-', a.action, a.table_name||'-', a.details||'-']),
          summaryValue: (auditLogs||[]).length, summaryLabel: 'Total Log',
        };
      case 'online-users':
        return {
          headers: ['Nama','Email','Role','Last Activity'],
          rows: (onlineUsers||[]).map((u: any) => [u.full_name||'-', u.email||'-', getRoleLabel(u.role), u.last_activity ? formatDate(u.last_activity) : '-']),
          summaryValue: (onlineUsers||[]).length, summaryLabel: 'User Online',
        };
      case 'user-activities':
        return {
          headers: ['Nama','Email','Role','Last Login','Last Activity'],
          rows: (users||[]).map((u: any) => [u.full_name||'-', u.email||'-', getRoleLabel(u.role), u.last_login ? formatDate(u.last_login) : '-', u.last_activity ? formatDate(u.last_activity) : '-']),
          summaryValue: (users||[]).length, summaryLabel: 'Total User',
        };

      default:
        return { headers: [], rows: [] };
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reportType, spareparts, suppliers, stockIn, stockOut, vehicles, drivers, maintenance, expensesTruck, expensesOp, monthlyRecap, auditLogs, onlineUsers, users, start, end, filterVehicle]);

  const { headers, rows, totalRow, summaryValue, summaryLabel } = reportData;
  const currentReport = REPORT_OPTIONS.find((r) => r.value === reportType)!;
  const reportLabel   = currentReport?.label || 'Laporan';
  const fileName      = `laporan_${reportType}_${new Date().toISOString().split('T')[0]}`;

  const canExport = role === 'owner' || role === 'admin' || (role === 'employee' && currentReport?.category !== 'monitoring');

  const exportOpts = { reportTitle: reportLabel, periode: periodeLabel, userName: user?.full_name, totalRow };
  const handleExportExcel = () => exportToExcelWithHeader(fileName, headers, rows, exportOpts);
  const handleExportCSV   = () => exportToCSVWithHeader(fileName, headers, rows, exportOpts);
  const handlePrint       = () => window.print();

  /* ── RENDER ─────────────────────────────────────────────── */
  return (
    <>
      {/* ── Print-only header (hidden on screen) ── */}
      <div className="hidden print:block print:mb-6">
        <div className="text-center border-b-2 border-gray-800 pb-4 mb-4">
          <h1 className="text-2xl font-bold tracking-wide">RETAMA JAYA ABADI</h1>
          <p className="text-sm text-gray-600">Sistem Inventory Sparepart</p>
          <h2 className="text-lg font-semibold mt-2">{reportLabel}</h2>
          <p className="text-xs text-gray-500 mt-1">Periode: {periodeLabel}</p>
          <p className="text-xs text-gray-500">Dicetak oleh: {user?.full_name} &nbsp;|&nbsp; Tanggal: {formatDate(new Date().toISOString())}</p>
        </div>
      </div>

      <div className="space-y-6 print:space-y-4">
        {/* Page header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 print:hidden">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Laporan</h1>
            <p className="text-gray-500 dark:text-gray-400">Cetak &amp; export laporan sistem</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button variant="outline" onClick={handlePrint}>
              <Printer className="w-4 h-4 mr-2" />
              Cetak
            </Button>
            {canExport && (
              <>
                <Button variant="outline" onClick={handleExportExcel}>
                  <Download className="w-4 h-4 mr-2" />
                  Export Excel
                </Button>
                <Button onClick={handleExportCSV}>
                  <Download className="w-4 h-4 mr-2" />
                  Export CSV
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Filter card */}
        <Card className="print:hidden">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Filter className="w-4 h-4" />
              Pilih Laporan &amp; Periode
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Row 1: report type + period mode */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <Select
                label="Jenis Laporan"
                options={[
                  { value: '', label: '── Master Data ──', disabled: true },
                  ...REPORT_OPTIONS.filter(r => r.category === 'master').map(r => ({ value: r.value, label: r.label })),
                  { value: '', label: '── Transaksi ──', disabled: true },
                  ...REPORT_OPTIONS.filter(r => r.category === 'transaksi').map(r => ({ value: r.value, label: r.label })),
                  { value: '', label: '── Monitoring ──', disabled: true },
                  ...REPORT_OPTIONS.filter(r => r.category === 'monitoring').map(r => ({ value: r.value, label: r.label })),
                ]}
                value={reportType}
                onChange={(e) => { if (e.target.value) setReportType(e.target.value as ReportType); }}
              />
              <Select
                label="Periode"
                options={[
                  { value: 'harian',        label: 'Hari Ini' },
                  { value: 'mingguan',      label: 'Minggu Ini' },
                  { value: 'bulanan',       label: 'Per Bulan' },
                  { value: 'tahunan',       label: 'Per Tahun' },
                  { value: 'rentang-bulan', label: 'Rentang Bulan' },
                  { value: 'custom',        label: 'Rentang Tanggal (Custom)' },
                ]}
                value={mode}
                onChange={(e) => setMode(e.target.value as PeriodMode)}
              />

              {/* year selector for bulanan / tahunan / monthly-recap */}
              {(mode === 'bulanan' || mode === 'tahunan' || reportType === 'monthly-recap') && (
                <Select
                  label="Tahun"
                  options={YEAR_OPTIONS.map(y => ({ value: String(y), label: String(y) }))}
                  value={String(year)}
                  onChange={(e) => setYear(Number(e.target.value))}
                />
              )}
            </div>

            {/* Row 2: secondary controls by mode */}
            {mode === 'bulanan' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <Select
                  label="Bulan"
                  options={MONTH_NAMES.map((m, i) => ({ value: String(i + 1), label: m }))}
                  value={String(month)}
                  onChange={(e) => setMonth(Number(e.target.value))}
                />
              </div>
            )}

            {mode === 'rentang-bulan' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <Select
                  label="Dari Bulan"
                  options={MONTH_NAMES.map((m, i) => ({ value: String(i + 1), label: m }))}
                  value={String(rsMonth)}
                  onChange={(e) => setRsMonth(Number(e.target.value))}
                />
                <Select
                  label="Tahun"
                  options={YEAR_OPTIONS.map(y => ({ value: String(y), label: String(y) }))}
                  value={String(rsYear)}
                  onChange={(e) => setRsYear(Number(e.target.value))}
                />
                <Select
                  label="Sampai Bulan"
                  options={MONTH_NAMES.map((m, i) => ({ value: String(i + 1), label: m }))}
                  value={String(reMonth)}
                  onChange={(e) => setReMonth(Number(e.target.value))}
                />
                <Select
                  label="Tahun"
                  options={YEAR_OPTIONS.map(y => ({ value: String(y), label: String(y) }))}
                  value={String(reYear)}
                  onChange={(e) => setReYear(Number(e.target.value))}
                />
              </div>
            )}

            {mode === 'custom' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Tanggal Mulai" type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} />
                <Input label="Tanggal Akhir" type="date" value={customEnd}   onChange={(e) => setCustomEnd(e.target.value)} />
              </div>
            )}

            {/* Extra filters */}
            {(reportType === 'maintenance' || reportType === 'expenses-truck') && (
              <Select
                label="Filter Kendaraan"
                options={[{ value: '', label: 'Semua Kendaraan' }, ...(vehicles||[]).map(v => ({ value: v.id, label: v.police_number }))]}
                value={filterVehicle}
                onChange={(e) => setFilterVehicle(e.target.value)}
              />
            )}
            {(reportType === 'stock-in' || reportType === 'spareparts') && (
              <Select
                label="Filter Supplier"
                options={[{ value: '', label: 'Semua Supplier' }, ...(suppliers||[]).map(s => ({ value: s.id, label: s.name }))]}
                value={filterSupplier}
                onChange={(e) => setFilterSupplier(e.target.value)}
              />
            )}

            {/* Active period badge */}
            <div className="flex items-center gap-2 pt-1">
              <span className="text-sm text-gray-500">Periode aktif:</span>
              <Badge variant="info">{periodeLabel}</Badge>
              {summaryLabel && summaryValue !== undefined && (
                <>
                  <span className="text-sm text-gray-500 ml-4">{summaryLabel}:</span>
                  <Badge variant="success">
                    {summaryValue >= 1000 ? formatCurrency(summaryValue) : summaryValue}
                  </Badge>
                </>
              )}
            </div>
          </CardContent>
        </Card>

{/* Preview table */}
<div id="print-area">
  <Card className="print:shadow-none print:border-0 print:bg-white">
          <CardHeader className="print:border-b print:border-gray-300">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base">
                {currentReport?.icon}
                {reportLabel}
                <span className="text-sm font-normal text-gray-500 print:text-gray-600">— {periodeLabel}</span>
              </CardTitle>
              <span className="text-sm text-gray-500 print:hidden">{rows.length} baris</span>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {rows.length > 0 ? (
              <div className="overflow-x-auto print:overflow-visible">
                <table className="w-full divide-y divide-gray-200 dark:divide-gray-700 print:divide-gray-400 text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-800 print:bg-gray-100">
                    <tr>
                      <th className="px-3 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide w-10">No</th>
                      {headers.map((h) => (
                        <th key={h} className="px-3 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-100 dark:divide-gray-800 print:divide-gray-300">
                    {rows.map((row, i) => (
                      <tr key={i} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors print:hover:bg-transparent">
                        <td className="px-3 py-2 text-gray-400 tabular-nums">{i + 1}</td>
                        {row.map((val, j) => (
                          <td key={j} className="px-3 py-2 text-gray-900 dark:text-gray-100 whitespace-nowrap">
                            {typeof val === 'number' && val >= 1000
                              ? <span className="tabular-nums">{formatCurrency(val)}</span>
                              : String(val ?? '')}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                  {totalRow && (
                    <tfoot>
                      <tr className="bg-blue-50 dark:bg-blue-900/20 font-semibold print:bg-gray-200">
                        <td className="px-3 py-2 text-gray-700 dark:text-gray-200" colSpan={2}>{totalRow.label}</td>
                        {totalRow.values.map((val, j) => (
                          <td key={j} className="px-3 py-2 text-gray-900 dark:text-gray-100 tabular-nums">
                            {typeof val === 'number' && val >= 1000 ? formatCurrency(val) : String(val ?? '')}
                          </td>
                        ))}
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            ) : (
              <div className="py-16 text-center text-gray-400">
                <Calendar className="w-10 h-10 mx-auto mb-3 opacity-40" />
                <p>Tidak ada data untuk periode yang dipilih.</p>
              </div>
            )}
          </CardContent>
        </Card>
        </div>

        {/* Print action bar (print-only) */}
        <div className="hidden print:block text-xs text-gray-400 text-center pt-4 border-t border-gray-200">
          Dicetak dari Retama Inventory System &nbsp;|&nbsp; {new Date().toLocaleString('id-ID')}
        </div>
      </div>

      {/* Global print styles */}
<style>{`
@media print {

  @page {
    size: A4 landscape;
    margin: 12mm;
  }

  html,
  body{
    margin:0 !important;
    padding:0 !important;
    background:#fff !important;
    color:#000 !important;
    font-family:Arial, Helvetica, sans-serif;
    -webkit-print-color-adjust:exact;
    print-color-adjust:exact;
  }

  body *{
    visibility:hidden;
  }

  .print\\:block,
  .print\\:block *,
  #print-area,
  #print-area *{
    visibility:visible;
  }

  .print\\:hidden{
    display:none !important;
  }

  #print-area{
    position:absolute;
    top:110px;
    left:0;
    width:100%;
    background:#fff !important;
    overflow:visible !important;
  }

  .overflow-x-auto{
    overflow:visible !important;
  }

  /* ===== HILANGKAN DARK MODE ===== */

  .dark,
  .dark *,
  [class*="dark:"]{
    background:#fff !important;
    color:#000 !important;
  }

  .bg-gray-900,
  .bg-gray-800,
  .bg-gray-700,
  .bg-slate-900,
  .bg-slate-800,
  .bg-slate-700,
  .bg-neutral-900,
  .bg-neutral-800,
  .bg-neutral-700,
  .bg-black{
    background:#fff !important;
  }

  .text-white,
  .text-gray-100,
  .text-gray-200,
  .text-gray-300{
    color:#000 !important;
  }

  .divide-gray-700,
  .divide-gray-800{
    border-color:#999 !important;
  }

  /* ===== CARD ===== */

  .shadow,
  .shadow-sm,
  .shadow-md,
  .shadow-lg,
  .shadow-xl{
    box-shadow:none !important;
  }

  .rounded,
  .rounded-md,
  .rounded-lg,
  .rounded-xl{
    border-radius:0 !important;
  }

  table{
    width:100%;
    border-collapse:collapse;
    table-layout:auto;
    font-size:10px;
    background:#fff !important;
  }

  thead{
    display:table-header-group;
  }

  tfoot{
    display:table-footer-group;
  }

  tbody tr{
    page-break-inside:avoid;
    break-inside:avoid;
  }

  th{
    background:#f3f4f6 !important;
    color:#000 !important;
    border:1px solid #666 !important;
    padding:7px 6px;
    font-size:10px;
    font-weight:bold;
    text-transform:uppercase;
    white-space:nowrap;
    text-align:center;
  }

  td{
    background:#fff !important;
    color:#000 !important;
    border:1px solid #999 !important;
    padding:6px;
    font-size:9px;
    vertical-align:middle;
    white-space:nowrap;
    font-variant-numeric:tabular-nums;
  }

  tfoot td{
    background:#f3f4f6 !important;
    font-weight:bold;
  }

  /* =======================
     LEBAR KOLOM
  ======================= */

  th:first-child,
  td:first-child{
    width:35px;
    text-align:center;
  }

  th:nth-child(2),
  td:nth-child(2){
    width:90px;
  }

  th:nth-child(3),
  td:nth-child(3){
    min-width:180px;
  }

  th:nth-child(4),
  td:nth-child(4){
    width:110px;
  }

  th:nth-child(5),
  td:nth-child(5){
    width:100px;
  }

  th:nth-child(6),
  td:nth-child(6){
    width:120px;
  }

  th:nth-child(7),
  td:nth-child(7),
  th:nth-child(8),
  td:nth-child(8){
    width:95px;
    text-align:right;
  }

  th:nth-child(9),
  td:nth-child(9){
    width:55px;
    text-align:center;
  }

  th:nth-child(10),
  td:nth-child(10){
    width:60px;
    text-align:center;
  }

  th:nth-child(11),
  td:nth-child(11){
    width:55px;
    text-align:center;
  }

  th:nth-child(12),
  td:nth-child(12){
    width:70px;
    text-align:center;
  }

  th:nth-child(13),
  td:nth-child(13){
    width:110px;
    text-align:right;
  }

  img{
    max-width:100%;
  }

}
`}</style>
    </>
  );
}
