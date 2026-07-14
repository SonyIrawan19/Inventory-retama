import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, FileInput, FileOutput, Wrench, Replace, DollarSign, CalendarClock, Download, FileSpreadsheet } from 'lucide-react';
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
  Badge,
  Loading,
  EmptyState,
} from '../../components/ui';
import { useVehicleHistory, useVehicles } from '../../hooks';
import { formatDate, formatCurrency } from '../../lib/utils';
import { clsx } from 'clsx';
import { exportToCSV, exportToExcel } from '../../lib/exportUtils';

type HistoryTab = 'stockIn' | 'stockOut' | 'maintenance' | 'replacement' | 'expense' | 'service';

const TABS: { type: HistoryTab; label: string; icon: React.ReactNode }[] = [
  { type: 'stockIn', label: 'Barang Masuk', icon: <FileInput className="w-4 h-4" /> },
  { type: 'stockOut', label: 'Barang Keluar', icon: <FileOutput className="w-4 h-4" /> },
  { type: 'maintenance', label: 'Maintenance', icon: <Wrench className="w-4 h-4" /> },
  { type: 'replacement', label: 'Penggantian Sparepart', icon: <Replace className="w-4 h-4" /> },
  { type: 'expense', label: 'Pengeluaran Truck', icon: <DollarSign className="w-4 h-4" /> },
  { type: 'service', label: 'Jadwal Service', icon: <CalendarClock className="w-4 h-4" /> },
];

export function VehicleHistoryPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<HistoryTab>('stockIn');

  const { data: vehicles } = useVehicles();
  const vehicle = vehicles?.find((v) => v.id === id);
  const { data: history, isLoading } = useVehicleHistory(id || '');

  if (isLoading) return <Loading text="Memuat riwayat kendaraan..." />;

  if (!vehicle) {
    return (
      <EmptyState
        icon={<ArrowLeft className="w-8 h-8" />}
        title="Kendaraan tidak ditemukan"
        description="Kendaraan tidak ada atau telah dihapus"
        action={<Button onClick={() => navigate('/data-kendaraan')}>Kembali ke Data Kendaraan</Button>}
      />
    );
  }

  const handleExport = (format: 'csv' | 'excel') => {
    if (!history) return;
    const tab = TABS.find((t) => t.type === activeTab);
    const filename = `riwayat-${vehicle.police_number}-${tab?.label || activeTab}`;
    let headers: string[] = [];
    let rows: (string | number | null)[][] = [];

    if (activeTab === 'stockIn') {
      headers = ['Tanggal', 'Sparepart', 'Kode', 'Jumlah', 'Harga Beli', 'Supplier', 'User'];
      rows = history.stockIn.map((r: any) => [formatDate(r.date), r.sparepart?.name || '-', r.sparepart?.code || '-', r.quantity, formatCurrency(r.buy_price || 0), r.supplier?.name || '-', r.created_by_user?.full_name || '-']);
    } else if (activeTab === 'stockOut') {
      headers = ['Tanggal', 'Sparepart', 'Kode', 'Jumlah', 'User'];
      rows = history.stockOut.map((r: any) => [formatDate(r.date), r.sparepart?.name || '-', r.sparepart?.code || '-', r.quantity, r.created_by_user?.full_name || '-']);
    } else if (activeTab === 'maintenance') {
      headers = ['Tanggal', 'Nomor Nota', 'Jenis', 'Jumlah Item', 'User'];
      rows = history.maintenance.map((r: any) => [formatDate(r.maintenance_date), r.invoice_number, r.type, r.items?.length || 0, r.created_by_user?.full_name || '-']);
    } else if (activeTab === 'replacement') {
      headers = ['Tanggal', 'Sparepart Lama', 'Sparepart Baru', 'Catatan', 'User'];
      rows = history.replacements.map((r: any) => [formatDate(r.replacement_date), r.old_sparepart?.name || '-', r.new_sparepart?.name || '-', r.notes || '-', r.created_by_user?.full_name || '-']);
    } else if (activeTab === 'expense') {
      headers = ['Tanggal', 'Jenis', 'Jumlah', 'Keterangan', 'User'];
      rows = history.expenses.map((r: any) => [formatDate(r.date), r.expense_type, formatCurrency(r.amount || 0), r.notes || '-', r.created_by_user?.full_name || '-']);
    } else if (activeTab === 'service') {
      headers = ['Tanggal Service', 'Jenis Service', 'Status', 'Reminder', 'Catatan'];
      rows = history.serviceSchedules.map((r: any) => [formatDate(r.next_service_date), r.service_type, r.status, r.reminder ? 'Aktif' : 'Nonaktif', r.notes || '-']);
    }

    if (format === 'csv') exportToCSV(filename, headers, rows);
    else exportToExcel(filename, headers, rows);
  };

  const renderTable = () => {
    if (activeTab === 'stockIn') {
      if (history.stockIn.length === 0) return <EmptyState icon={<FileInput className="w-8 h-8" />} title="Tidak ada riwayat barang masuk" />;
      return (
        <Card>
          <Table>
            <TableHeader><TableRow><TableHead>Tanggal</TableHead><TableHead>Sparepart</TableHead><TableHead>Kode</TableHead><TableHead align="right">Jumlah</TableHead><TableHead align="right">Harga Beli</TableHead><TableHead>Supplier</TableHead><TableHead>User</TableHead></TableRow></TableHeader>
            <TableBody>
              {history.stockIn.map((r: any) => (
                <TableRow key={r.id}>
                  <TableCell>{formatDate(r.date)}</TableCell>
                  <TableCell>{r.sparepart?.name || '-'}</TableCell>
                  <TableCell><span className="font-mono text-sm">{r.sparepart?.code || '-'}</span></TableCell>
                  <TableCell align="right">{r.quantity} {r.sparepart?.unit || ''}</TableCell>
                  <TableCell align="right">{formatCurrency(r.buy_price || 0)}</TableCell>
                  <TableCell>{r.supplier?.name || '-'}</TableCell>
                  <TableCell>{r.created_by_user?.full_name || '-'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      );
    }
    if (activeTab === 'stockOut') {
      if (history.stockOut.length === 0) return <EmptyState icon={<FileOutput className="w-8 h-8" />} title="Tidak ada riwayat barang keluar" />;
      return (
        <Card>
          <Table>
            <TableHeader><TableRow><TableHead>Tanggal</TableHead><TableHead>Sparepart</TableHead><TableHead>Kode</TableHead><TableHead align="right">Jumlah</TableHead><TableHead>User</TableHead></TableRow></TableHeader>
            <TableBody>
              {history.stockOut.map((r: any) => (
                <TableRow key={r.id}>
                  <TableCell>{formatDate(r.date)}</TableCell>
                  <TableCell>{r.sparepart?.name || '-'}</TableCell>
                  <TableCell><span className="font-mono text-sm">{r.sparepart?.code || '-'}</span></TableCell>
                  <TableCell align="right">{r.quantity} {r.sparepart?.unit || ''}</TableCell>
                  <TableCell>{r.created_by_user?.full_name || '-'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      );
    }
    if (activeTab === 'maintenance') {
      if (history.maintenance.length === 0) return <EmptyState icon={<Wrench className="w-8 h-8" />} title="Tidak ada riwayat maintenance" />;
      return (
        <Card>
          <Table>
            <TableHeader><TableRow><TableHead>Tanggal</TableHead><TableHead>Nomor Nota</TableHead><TableHead>Jenis</TableHead><TableHead align="right">Jumlah Item</TableHead><TableHead>User</TableHead></TableRow></TableHeader>
            <TableBody>
              {history.maintenance.map((r: any) => (
                <TableRow key={r.id}>
                  <TableCell>{formatDate(r.maintenance_date)}</TableCell>
                  <TableCell><span className="font-mono text-sm">{r.invoice_number}</span></TableCell>
                  <TableCell><Badge variant="info">{r.type}</Badge></TableCell>
                  <TableCell align="right">{r.items?.length || 0} item</TableCell>
                  <TableCell>{r.created_by_user?.full_name || '-'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      );
    }
    if (activeTab === 'replacement') {
      if (history.replacements.length === 0) return <EmptyState icon={<Replace className="w-8 h-8" />} title="Tidak ada riwayat penggantian" />;
      return (
        <Card>
          <Table>
            <TableHeader><TableRow><TableHead>Tanggal</TableHead><TableHead>Sparepart Lama</TableHead><TableHead>Sparepart Baru</TableHead><TableHead>Catatan</TableHead><TableHead>User</TableHead></TableRow></TableHeader>
            <TableBody>
              {history.replacements.map((r: any) => (
                <TableRow key={r.id}>
                  <TableCell>{formatDate(r.replacement_date)}</TableCell>
                  <TableCell>{r.old_sparepart ? <Badge variant="default">{r.old_sparepart.name}</Badge> : '-'}</TableCell>
                  <TableCell><Badge variant="success">{r.new_sparepart?.name || '-'}</Badge></TableCell>
                  <TableCell className="max-w-xs truncate">{r.notes || '-'}</TableCell>
                  <TableCell>{r.created_by_user?.full_name || '-'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      );
    }
    if (activeTab === 'expense') {
      if (history.expenses.length === 0) return <EmptyState icon={<DollarSign className="w-8 h-8" />} title="Tidak ada riwayat pengeluaran" />;
      return (
        <Card>
          <Table>
            <TableHeader><TableRow><TableHead>Tanggal</TableHead><TableHead>Jenis</TableHead><TableHead align="right">Jumlah</TableHead><TableHead>Keterangan</TableHead><TableHead>User</TableHead></TableRow></TableHeader>
            <TableBody>
              {history.expenses.map((r: any) => (
                <TableRow key={r.id}>
                  <TableCell>{formatDate(r.date)}</TableCell>
                  <TableCell><Badge variant="warning">{r.expense_type}</Badge></TableCell>
                  <TableCell align="right">{formatCurrency(r.amount || 0)}</TableCell>
                  <TableCell className="max-w-xs truncate">{r.notes || '-'}</TableCell>
                  <TableCell>{r.created_by_user?.full_name || '-'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      );
    }
    if (activeTab === 'service') {
      if (history.serviceSchedules.length === 0) return <EmptyState icon={<CalendarClock className="w-8 h-8" />} title="Tidak ada jadwal service" />;
      return (
        <Card>
          <Table>
            <TableHeader><TableRow><TableHead>Tanggal Service</TableHead><TableHead>Jenis Service</TableHead><TableHead>Status</TableHead><TableHead align="center">Reminder</TableHead><TableHead>Catatan</TableHead></TableRow></TableHeader>
            <TableBody>
              {history.serviceSchedules.map((r: any) => (
                <TableRow key={r.id}>
                  <TableCell>{formatDate(r.next_service_date)}</TableCell>
                  <TableCell>{r.service_type}</TableCell>
                  <TableCell><Badge variant="info">{r.status}</Badge></TableCell>
                  <TableCell align="center">{r.reminder ? 'Aktif' : 'Nonaktif'}</TableCell>
                  <TableCell className="max-w-xs truncate">{r.notes || '-'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      );
    }
    return null;
  };

  const currentData = activeTab === 'stockIn' ? history.stockIn
    : activeTab === 'stockOut' ? history.stockOut
    : activeTab === 'maintenance' ? history.maintenance
    : activeTab === 'replacement' ? history.replacements
    : activeTab === 'expense' ? history.expenses
    : history.serviceSchedules;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={() => navigate('/data-kendaraan')}>
            <ArrowLeft className="w-4 h-4 mr-1" /> Kembali
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              Riwayat Kendaraan
            </h1>
            <p className="text-gray-500 dark:text-gray-400">
              <span className="font-mono font-medium">{vehicle.police_number}</span>
              {vehicle.truck_brand ? ` - ${vehicle.truck_brand}` : ''}
              {vehicle.truck_type?.name ? ` (${vehicle.truck_type.name})` : ''}
            </p>
          </div>
        </div>
        {currentData.length > 0 && (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => handleExport('excel')}>
              <FileSpreadsheet className="w-4 h-4 mr-1" /> Export Excel
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleExport('csv')}>
              <Download className="w-4 h-4 mr-1" /> Export CSV
            </Button>
          </div>
        )}
      </div>

      {/* Tabs */}
      <Card>
        <CardContent className="p-2">
          <div className="flex flex-col sm:flex-row gap-1 overflow-x-auto">
            {TABS.map((tab) => {
              const count = tab.type === 'stockIn' ? history.stockIn.length
                : tab.type === 'stockOut' ? history.stockOut.length
                : tab.type === 'maintenance' ? history.maintenance.length
                : tab.type === 'replacement' ? history.replacements.length
                : tab.type === 'expense' ? history.expenses.length
                : history.serviceSchedules.length;
              return (
                <button
                  key={tab.type}
                  onClick={() => setActiveTab(tab.type)}
                  className={clsx(
                    'flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap',
                    activeTab === tab.type
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  )}
                >
                  {tab.icon}
                  {tab.label}
                  <span className={clsx('ml-1 text-xs px-1.5 py-0.5 rounded-full', activeTab === tab.type ? 'bg-blue-500' : 'bg-gray-200 dark:bg-gray-600')}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Tab Content */}
      {renderTable()}
    </div>
  );
}
