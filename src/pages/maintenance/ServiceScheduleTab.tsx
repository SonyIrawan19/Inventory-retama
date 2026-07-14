import { useState } from 'react';
import { Plus, Edit2, Trash2, CalendarClock, Download, FileSpreadsheet, Bell, BellOff } from 'lucide-react';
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
  Select,
  Modal,
  Badge,
  Loading,
  EmptyState,
  Alert,
  Pagination,
} from '../../components/ui';
import {
  useServiceSchedules,
  useCreateServiceSchedule,
  useUpdateServiceSchedule,
  useDeleteServiceSchedule,
  useVehicles,
} from '../../hooks';
import { formatDate } from '../../lib/utils';
import { useToast } from '../../stores/toastStore';
import { exportToCSV, exportToExcel } from '../../lib/exportUtils';
import type { ServiceSchedule, ServiceScheduleStatus } from '../../types/database';

const ITEMS_PER_PAGE = 10;

const STATUS_LABELS: Record<ServiceScheduleStatus, string> = {
  scheduled: 'Terjadwal',
  in_progress: 'Berlangsung',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
};

const STATUS_VARIANTS: Record<ServiceScheduleStatus, 'info' | 'warning' | 'success' | 'default'> = {
  scheduled: 'info',
  in_progress: 'warning',
  completed: 'success',
  cancelled: 'default',
};

function getDaysUntil(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr);
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function ServiceScheduleTab() {
  const [search, setSearch] = useState('');
  const [filterVehicle, setFilterVehicle] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<ServiceSchedule | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ServiceSchedule | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const { data: records, isLoading } = useServiceSchedules({
    vehicleId: filterVehicle || undefined,
    status: filterStatus || undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    search,
  });
  const { data: vehicles } = useVehicles();

  const createMutation = useCreateServiceSchedule();
  const updateMutation = useUpdateServiceSchedule();
  const deleteMutation = useDeleteServiceSchedule();
  const toast = useToast();

  const totalPages = Math.ceil((records?.length || 0) / ITEMS_PER_PAGE);
  const paginated = records?.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const handleSave = async (data: Partial<ServiceSchedule>) => {
    try {
      if (editing) {
        await updateMutation.mutateAsync({ id: editing.id, ...data });
        toast.success('Jadwal service berhasil diperbarui');
      } else {
        await createMutation.mutateAsync(data);
        toast.success('Jadwal service berhasil ditambahkan');
      }
      setShowModal(false);
      setEditing(null);
    } catch (error: any) {
      toast.error(error.message || 'Gagal menyimpan data');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleteError(null);
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      toast.success('Jadwal service berhasil dihapus');
      setDeleteTarget(null);
    } catch (error: any) {
      const msg = error?.message || '';
      if (msg.includes('foreign key') || msg.includes('violates') || msg.includes('constraint')) {
        setDeleteError('Data tidak dapat dihapus karena masih memiliki relasi dengan data transaksi lainnya.');
      } else {
        setDeleteError(msg || 'Gagal menghapus data. Silakan coba lagi.');
      }
    }
  };

  const handleToggleReminder = async (schedule: ServiceSchedule) => {
    try {
      await updateMutation.mutateAsync({ id: schedule.id, reminder: !schedule.reminder });
      toast.success(schedule.reminder ? 'Reminder dinonaktifkan' : 'Reminder diaktifkan');
    } catch (error: any) {
      toast.error(error.message || 'Gagal mengubah reminder');
    }
  };

  const handleExport = (format: 'csv' | 'excel') => {
    if (!records || records.length === 0) return;
    const headers = ['Tanggal Service', 'Kendaraan', 'Jenis Service', 'Status', 'Reminder', 'Hari Tersisa', 'Catatan'];
    const rows = records.map((r) => [
      formatDate(r.next_service_date),
      r.vehicle?.police_number || '-',
      r.service_type,
      STATUS_LABELS[r.status as ServiceScheduleStatus] || r.status,
      r.reminder ? 'Aktif' : 'Nonaktif',
      getDaysUntil(r.next_service_date),
      r.notes || '-',
    ]);
    if (format === 'csv') exportToCSV('jadwal-service', headers, rows);
    else exportToExcel('jadwal-service', headers, rows);
  };

  if (isLoading) return <Loading text="Memuat jadwal service..." />;

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col lg:flex-row gap-3">
            <div className="flex-1">
              <Input placeholder="Cari kendaraan atau jenis service..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <Select options={[{ value: '', label: 'Semua Kendaraan' }, ...(vehicles?.map((v) => ({ value: v.id, label: v.police_number })) || [])]} value={filterVehicle} onChange={(e) => setFilterVehicle(e.target.value)} />
            <Select options={[{ value: '', label: 'Semua Status' }, { value: 'scheduled', label: 'Terjadwal' }, { value: 'in_progress', label: 'Berlangsung' }, { value: 'completed', label: 'Selesai' }, { value: 'cancelled', label: 'Dibatalkan' }]} value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} />
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
          <div className="flex gap-2 mt-3">
            <Button variant="outline" size="sm" onClick={() => handleExport('excel')}><FileSpreadsheet className="w-4 h-4 mr-1" /> Export Excel</Button>
            <Button variant="outline" size="sm" onClick={() => handleExport('csv')}><Download className="w-4 h-4 mr-1" /> Export CSV</Button>
          </div>
        </CardContent>
      </Card>

      {paginated && paginated.length > 0 ? (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tanggal Service</TableHead>
                <TableHead>Kendaraan</TableHead>
                <TableHead>Jenis Service</TableHead>
                <TableHead>Status</TableHead>
                <TableHead align="center">Reminder</TableHead>
                <TableHead align="right">Hari Tersisa</TableHead>
                <TableHead>Catatan</TableHead>
                <TableHead align="center">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginated.map((r) => {
                const days = getDaysUntil(r.next_service_date);
                return (
                  <TableRow key={r.id}>
                    <TableCell>
                      <span className={days < 0 && r.status !== 'completed' ? 'text-red-600 font-medium' : days <= 7 && r.status === 'scheduled' ? 'text-orange-600 font-medium' : ''}>
                        {formatDate(r.next_service_date)}
                      </span>
                    </TableCell>
                    <TableCell><span className="font-medium">{r.vehicle?.police_number || '-'}</span></TableCell>
                    <TableCell>{r.service_type}</TableCell>
                    <TableCell><Badge variant={STATUS_VARIANTS[r.status as ServiceScheduleStatus] || 'default'}>{STATUS_LABELS[r.status as ServiceScheduleStatus] || r.status}</Badge></TableCell>
                    <TableCell align="center">
                      <button onClick={() => handleToggleReminder(r)} className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700">
                        {r.reminder ? <Bell className="w-4 h-4 text-blue-500" /> : <BellOff className="w-4 h-4 text-gray-400" />}
                      </button>
                    </TableCell>
                    <TableCell align="right">
                      {r.status === 'completed' ? <span className="text-gray-400">-</span> : days < 0 ? <Badge variant="error">Terlambat {Math.abs(days)}h</Badge> : days <= 7 ? <Badge variant="warning">{days}h lagi</Badge> : <span>{days}h</span>}
                    </TableCell>
                    <TableCell className="max-w-xs truncate">{r.notes || '-'}</TableCell>
                    <TableCell align="center">
                      <div className="flex items-center justify-center gap-1">
                        <Button variant="ghost" size="sm" onClick={() => { setEditing(r); setShowModal(true); }}><Edit2 className="w-4 h-4" /></Button>
                        <Button variant="ghost" size="sm" onClick={() => { setDeleteTarget(r); setDeleteError(null); }}><Trash2 className="w-4 h-4 text-red-500" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          {totalPages > 1 && (
            <div className="p-4 border-t border-gray-200 dark:border-gray-700">
              <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
            </div>
          )}
        </Card>
      ) : (
        <EmptyState
          icon={<CalendarClock className="w-8 h-8" />}
          title="Tidak ada jadwal service"
          description="Belum ada jadwal service yang dibuat"
          action={<Button onClick={() => { setEditing(null); setShowModal(true); }}><Plus className="w-4 h-4 mr-2" /> Tambah Jadwal</Button>}
        />
      )}

      {showModal && (
        <ServiceScheduleFormModal
          isOpen={showModal}
          onClose={() => { setShowModal(false); setEditing(null); }}
          editing={editing}
          vehicles={vehicles || []}
          onSave={handleSave}
          isLoading={createMutation.isPending || updateMutation.isPending}
        />
      )}

      <Modal isOpen={!!deleteTarget} onClose={() => { setDeleteTarget(null); setDeleteError(null); }} title="Hapus Jadwal Service" size="sm">
        <div className="space-y-4">
          {deleteError ? (
            <>
              <Alert variant="error">{deleteError}</Alert>
              <div className="flex justify-end"><Button variant="outline" onClick={() => { setDeleteTarget(null); setDeleteError(null); }}>Tutup</Button></div>
            </>
          ) : (
            <>
              <Alert variant="warning">Apakah Anda yakin ingin menghapus data ini? Tindakan ini tidak dapat dibatalkan.</Alert>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setDeleteTarget(null)}>Batal</Button>
                <Button variant="danger" onClick={handleDelete} isLoading={deleteMutation.isPending}>Hapus</Button>
              </div>
            </>
          )}
        </div>
      </Modal>
    </div>
  );
}

interface ServiceScheduleFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editing: ServiceSchedule | null;
  vehicles: { id: string; police_number: string }[];
  onSave: (data: Partial<ServiceSchedule>) => void;
  isLoading?: boolean;
}

function ServiceScheduleFormModal({ isOpen, onClose, editing, vehicles, onSave, isLoading }: ServiceScheduleFormModalProps) {
  const [formData, setFormData] = useState({
    vehicle_id: editing?.vehicle_id || '',
    next_service_date: editing?.next_service_date || new Date().toISOString().split('T')[0],
    service_type: editing?.service_type || 'Routine Service',
    status: editing?.status || 'scheduled',
    reminder: editing?.reminder ?? true,
    notes: editing?.notes || '',
  });
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!formData.vehicle_id) { setError('Pilih kendaraan'); return; }
    if (!formData.next_service_date) { setError('Pilih tanggal service'); return; }

    onSave({
      vehicle_id: formData.vehicle_id,
      next_service_date: formData.next_service_date,
      service_type: formData.service_type,
      status: formData.status as ServiceScheduleStatus,
      reminder: formData.reminder,
      notes: formData.notes || null,
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={editing ? 'Edit Jadwal Service' : 'Tambah Jadwal Service'} size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <Alert variant="error">{error}</Alert>}
        <div className="grid grid-cols-2 gap-4">
          <Select label="Kendaraan" options={[{ value: '', label: 'Pilih Kendaraan' }, ...vehicles.map((v) => ({ value: v.id, label: v.police_number }))]} value={formData.vehicle_id} onChange={(e) => setFormData({ ...formData, vehicle_id: e.target.value })} />
          <Input label="Tanggal Service Berikutnya" type="date" value={formData.next_service_date} onChange={(e) => setFormData({ ...formData, next_service_date: e.target.value })} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Input label="Jenis Service" value={formData.service_type} onChange={(e) => setFormData({ ...formData, service_type: e.target.value })} placeholder="Contoh: Routine Service" />
          <Select label="Status" options={[{ value: 'scheduled', label: 'Terjadwal' }, { value: 'in_progress', label: 'Berlangsung' }, { value: 'completed', label: 'Selesai' }, { value: 'cancelled', label: 'Dibatalkan' }]} value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })} />
        </div>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={formData.reminder} onChange={(e) => setFormData({ ...formData, reminder: e.target.checked })} className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
          <span className="text-sm font-medium">Aktifkan Reminder</span>
        </label>
        <Input label="Catatan" value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Batal</Button>
          <Button type="submit" isLoading={isLoading}>{editing ? 'Simpan Perubahan' : 'Tambah Jadwal'}</Button>
        </div>
      </form>
    </Modal>
  );
}
