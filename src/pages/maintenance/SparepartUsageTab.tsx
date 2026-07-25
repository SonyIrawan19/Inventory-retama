import { useState } from 'react';
import { Plus, Edit2, Trash2, History, Download, FileSpreadsheet } from 'lucide-react';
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
  useSparepartUsageHistory,
  useCreateSparepartUsage,
  useUpdateSparepartUsage,
  useDeleteSparepartUsage,
  useVehicles,
  useDrivers,
  useSpareparts,
  useSparepartTypes,
} from '../../hooks';
import { formatDate } from '../../lib/utils';
import { useToast } from '../../stores/toastStore';
import { exportToCSV, exportToExcel } from '../../lib/exportUtils';
import type { SparepartUsageHistory } from '../../types/database';

const ITEMS_PER_PAGE = 10;
function getUsageDuration(usageDate: string) {
  const start = new Date(`${usageDate}T00:00:00`);
  const today = new Date();

  start.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);

  const diffTime = today.getTime() - start.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1;

  if (diffDays <= 1) {
    return '1 hari';
  }

  if (diffDays < 30) {
    return `${diffDays} hari`;
  }

  const months = Math.floor(diffDays / 30);
  const days = diffDays % 30;

  if (days === 0) {
    return `${months} bulan`;
  }

  return `${months} bulan ${days} hari`;
}
export function SparepartUsageTab() {
  const [search, setSearch] = useState('');
  const [filterVehicle, setFilterVehicle] = useState('');
  const [filterType, setFilterType] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<SparepartUsageHistory | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SparepartUsageHistory | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const { data: records, isLoading } = useSparepartUsageHistory({
    vehicleId: filterVehicle || undefined,
    sparepartTypeId: filterType || undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    search,
  });
  const { data: vehicles } = useVehicles();
  const { data: drivers } = useDrivers();
  const { data: spareparts } = useSpareparts();
  const { data: sparepartTypes } = useSparepartTypes();

  const createMutation = useCreateSparepartUsage();
  const updateMutation = useUpdateSparepartUsage();
  const deleteMutation = useDeleteSparepartUsage();
  const toast = useToast();

  const totalPages = Math.ceil((records?.length || 0) / ITEMS_PER_PAGE);
  const paginated = records?.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const handleSave = async (data: Partial<SparepartUsageHistory>) => {
    try {
      if (editing) {
        await updateMutation.mutateAsync({ id: editing.id, ...data });
        toast.success('Riwayat pemakaian berhasil diperbarui');
      } else {
        await createMutation.mutateAsync(data);
        toast.success('Riwayat pemakaian berhasil ditambahkan');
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
      toast.success('Riwayat pemakaian berhasil dihapus');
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

  const handleExport = (format: 'csv' | 'excel') => {
    if (!records || records.length === 0) return;
    const headers = ['Tanggal', 'Nomor Kendaraan', 'Sopir', 'Jenis Sparepart', 'Nama Sparepart', 'Jumlah', 'Kilometer', 'Keterangan', 'User Input'];
    const rows = records.map((r) => [
      formatDate(r.usage_date),
      r.vehicle?.police_number || '-',
      r.driver?.name || '-',
      r.sparepart?.sparepart_type?.name || '-',
      r.sparepart?.name || '-',
      r.quantity,
      r.kilometer || '-',
      r.notes || '-',
      r.created_by_user?.full_name || '-',
    ]);
    if (format === 'csv') exportToCSV('riwayat-pemakaian-sparepart', headers, rows);
    else exportToExcel('riwayat-pemakaian-sparepart', headers, rows);
  };

  if (isLoading) return <Loading text="Memuat riwayat pemakaian..." />;

  return (
    <div className="space-y-4">
      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col lg:flex-row gap-3">
            <div className="flex-1">
              <Input
                placeholder="Cari kendaraan, sopir, atau sparepart..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select
              options={[{ value: '', label: 'Semua Kendaraan' }, ...(vehicles?.map((v) => ({ value: v.id, label: v.police_number })) || [])]}
              value={filterVehicle}
              onChange={(e) => setFilterVehicle(e.target.value)}
            />
            <Select
              options={[{ value: '', label: 'Semua Jenis' }, ...(sparepartTypes?.map((t) => ({ value: t.id, label: t.name })) || [])]}
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
            />
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
          <div className="flex gap-2 mt-3">
            <Button variant="outline" size="sm" onClick={() => handleExport('excel')}>
              <FileSpreadsheet className="w-4 h-4 mr-1" /> Export Excel
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleExport('csv')}>
              <Download className="w-4 h-4 mr-1" /> Export CSV
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      {paginated && paginated.length > 0 ? (
        <Card>
<Table>
  <TableHeader>
    <TableRow>
      <TableHead>Tanggal</TableHead>
      <TableHead>Nomor Kendaraan</TableHead>
      <TableHead>Sopir</TableHead>
      <TableHead>Jenis Sparepart</TableHead>
      <TableHead>Kode Sparepart</TableHead>
      <TableHead>Nama Sparepart</TableHead>

      {/* BARU */}
      <TableHead>Lama Pemakaian</TableHead>

      <TableHead align="right">Jumlah</TableHead>
      <TableHead align="right">Kilometer</TableHead>
      <TableHead>Keterangan</TableHead>
      <TableHead>User Input</TableHead>
      <TableHead align="center">Aksi</TableHead>
    </TableRow>
  </TableHeader>

  <TableBody>
    {paginated.map((r) => (
      <TableRow key={r.id}>
        <TableCell>{formatDate(r.usage_date)}</TableCell>

        <TableCell>
          <span className="font-medium">
            {r.vehicle?.police_number || '-'}
          </span>
        </TableCell>

        <TableCell>{r.driver?.name || '-'}</TableCell>

        <TableCell>
          <Badge variant="info">
            {r.sparepart?.sparepart_type?.name || '-'}
          </Badge>
        </TableCell>

        <TableCell>
          <span className="font-mono font-medium">
            {r.sparepart?.code || '-'}
          </span>
        </TableCell>

        <TableCell>
          {r.sparepart?.name || '-'}
        </TableCell>

        {/* LAMA PEMAKAIAN */}
        <TableCell>
          {r.usage_date ? getUsageDuration(r.usage_date) : '-'}
        </TableCell>

        <TableCell align="right">
          {r.quantity} {r.sparepart?.unit || ''}
        </TableCell>

        <TableCell align="right">
          {r.kilometer ? `${r.kilometer} km` : '-'}
        </TableCell>

        <TableCell className="max-w-xs truncate">
          {r.notes || '-'}
        </TableCell>

        <TableCell>
          {r.created_by_user?.full_name || '-'}
        </TableCell>

        <TableCell align="center">
          <div className="flex items-center justify-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setEditing(r);
                setShowModal(true);
              }}
            >
              <Edit2 className="w-4 h-4" />
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setDeleteTarget(r);
                setDeleteError(null);
              }}
            >
              <Trash2 className="w-4 h-4 text-red-500" />
            </Button>
          </div>
        </TableCell>
      </TableRow>
    ))}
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
          icon={<History className="w-8 h-8" />}
          title="Tidak ada riwayat pemakaian"
          description="Belum ada data pemakaian sparepart"
          action={
            <Button onClick={() => { setEditing(null); setShowModal(true); }}>
              <Plus className="w-4 h-4 mr-2" /> Tambah Data
            </Button>
          }
        />
      )}

      {/* Form Modal */}
      {showModal && (
        <UsageFormModal
          isOpen={showModal}
          onClose={() => { setShowModal(false); setEditing(null); }}
          editing={editing}
          vehicles={vehicles || []}
          drivers={drivers || []}
          spareparts={spareparts || []}
          onSave={handleSave}
          isLoading={createMutation.isPending || updateMutation.isPending}
        />
      )}

      {/* Delete Modal */}
      <Modal isOpen={!!deleteTarget} onClose={() => { setDeleteTarget(null); setDeleteError(null); }} title="Hapus Riwayat Pemakaian" size="sm">
        <div className="space-y-4">
          {deleteError ? (
            <>
              <Alert variant="error">{deleteError}</Alert>
              <div className="flex justify-end">
                <Button variant="outline" onClick={() => { setDeleteTarget(null); setDeleteError(null); }}>Tutup</Button>
              </div>
            </>
          ) : (
            <>
              <Alert variant="warning">
                Apakah Anda yakin ingin menghapus data ini? Tindakan ini tidak dapat dibatalkan.
              </Alert>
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

interface UsageFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editing: SparepartUsageHistory | null;
  vehicles: { id: string; police_number: string; driver_id: string | null }[];
  drivers: { id: string; name: string }[];
  spareparts: { id: string; code: string; name: string; unit: string; sparepart_type_id: string | null; sparepart_type?: { name: string } | null }[];
  onSave: (data: Partial<SparepartUsageHistory>) => void;
  isLoading?: boolean;
}

function UsageFormModal({ isOpen, onClose, editing, vehicles, drivers, spareparts, onSave, isLoading }: UsageFormModalProps) {
  const [formData, setFormData] = useState({
    vehicle_id: editing?.vehicle_id || '',
    driver_id: editing?.driver_id || '',
    sparepart_id: editing?.sparepart_id || '',
    quantity: editing?.quantity || 1,
    usage_date: editing?.usage_date || new Date().toISOString().split('T')[0],
    kilometer: editing?.kilometer || '',
    notes: editing?.notes || '',
  });
  const [error, setError] = useState('');

  const handleVehicleChange = (vehicleId: string) => {
    const v = vehicles.find((v) => v.id === vehicleId);
    setFormData({ ...formData, vehicle_id: vehicleId, driver_id: v?.driver_id || '' });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!formData.vehicle_id) { setError('Pilih kendaraan'); return; }
    if (!formData.sparepart_id) { setError('Pilih sparepart'); return; }
    if (formData.quantity < 1) { setError('Jumlah minimal 1'); return; }

    onSave({
      vehicle_id: formData.vehicle_id,
      driver_id: formData.driver_id || null,
      sparepart_id: formData.sparepart_id,
      quantity: Number(formData.quantity),
      usage_date: formData.usage_date,
      kilometer: formData.kilometer ? Number(formData.kilometer) : null,
      notes: formData.notes || null,
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={editing ? 'Edit Riwayat Pemakaian' : 'Tambah Riwayat Pemakaian'} size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <Alert variant="error">{error}</Alert>}
        <div className="grid grid-cols-2 gap-4">
          <Select label="Kendaraan" options={[{ value: '', label: 'Pilih Kendaraan' }, ...vehicles.map((v) => ({ value: v.id, label: v.police_number }))]} value={formData.vehicle_id} onChange={(e) => handleVehicleChange(e.target.value)} />
          <Select label="Sopir" options={[{ value: '', label: 'Pilih Sopir' }, ...drivers.map((d) => ({ value: d.id, label: d.name }))]} value={formData.driver_id} onChange={(e) => setFormData({ ...formData, driver_id: e.target.value })} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Select label="Sparepart" options={[{ value: '', label: 'Pilih Sparepart' }, ...spareparts.map((s) => ({ value: s.id, label: `${s.code} - ${s.name}` }))]} value={formData.sparepart_id} onChange={(e) => setFormData({ ...formData, sparepart_id: e.target.value })} />
          <Input label="Jumlah" type="number" min={1} value={formData.quantity} onChange={(e) => setFormData({ ...formData, quantity: Number(e.target.value) })} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Input label="Tanggal Pemasangan" type="date" value={formData.usage_date} onChange={(e) => setFormData({ ...formData, usage_date: e.target.value })} />
          <Input label="Kilometer Kendaraan" type="number" value={formData.kilometer} onChange={(e) => setFormData({ ...formData, kilometer: e.target.value })} placeholder="Opsional" />
        </div>
        <Input label="Keterangan" value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Batal</Button>
          <Button type="submit" isLoading={isLoading}>{editing ? 'Simpan Perubahan' : 'Tambah Data'}</Button>
        </div>
      </form>
    </Modal>
  );
}
