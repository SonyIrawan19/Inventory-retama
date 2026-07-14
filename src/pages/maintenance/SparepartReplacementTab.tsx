import { useState } from 'react';
import { Plus, Edit2, Trash2, Replace, Download, FileSpreadsheet } from 'lucide-react';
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
  useSparepartReplacementHistory,
  useCreateSparepartReplacement,
  useUpdateSparepartReplacement,
  useDeleteSparepartReplacement,
  useVehicles,
  useSpareparts,
} from '../../hooks';
import { formatDate } from '../../lib/utils';
import { useToast } from '../../stores/toastStore';
import { exportToCSV, exportToExcel } from '../../lib/exportUtils';
import type { SparepartReplacementHistory } from '../../types/database';

const ITEMS_PER_PAGE = 10;

export function SparepartReplacementTab() {
  const [search, setSearch] = useState('');
  const [filterVehicle, setFilterVehicle] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<SparepartReplacementHistory | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SparepartReplacementHistory | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const { data: records, isLoading } = useSparepartReplacementHistory({
    vehicleId: filterVehicle || undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    search,
  });
  const { data: vehicles } = useVehicles();
  const { data: spareparts } = useSpareparts();

  const createMutation = useCreateSparepartReplacement();
  const updateMutation = useUpdateSparepartReplacement();
  const deleteMutation = useDeleteSparepartReplacement();
  const toast = useToast();

  const totalPages = Math.ceil((records?.length || 0) / ITEMS_PER_PAGE);
  const paginated = records?.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const handleSave = async (data: Partial<SparepartReplacementHistory>) => {
    try {
      if (editing) {
        await updateMutation.mutateAsync({ id: editing.id, ...data });
        toast.success('Riwayat penggantian berhasil diperbarui');
      } else {
        await createMutation.mutateAsync(data);
        toast.success('Riwayat penggantian berhasil ditambahkan');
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
      toast.success('Riwayat penggantian berhasil dihapus');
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
    const headers = ['Tanggal', 'Kendaraan', 'Sparepart Lama', 'Sparepart Baru', 'Catatan', 'User'];
    const rows = records.map((r) => [
      formatDate(r.replacement_date),
      r.vehicle?.police_number || '-',
      r.old_sparepart?.name || '-',
      r.new_sparepart?.name || '-',
      r.notes || '-',
      r.created_by_user?.full_name || '-',
    ]);
    if (format === 'csv') exportToCSV('riwayat-penggantian-sparepart', headers, rows);
    else exportToExcel('riwayat-penggantian-sparepart', headers, rows);
  };

  if (isLoading) return <Loading text="Memuat riwayat penggantian..." />;

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col lg:flex-row gap-3">
            <div className="flex-1">
              <Input placeholder="Cari kendaraan atau sparepart..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <Select options={[{ value: '', label: 'Semua Kendaraan' }, ...(vehicles?.map((v) => ({ value: v.id, label: v.police_number })) || [])]} value={filterVehicle} onChange={(e) => setFilterVehicle(e.target.value)} />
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
                <TableHead>Tanggal</TableHead>
                <TableHead>Kendaraan</TableHead>
                <TableHead>Sparepart Lama</TableHead>
                <TableHead>Sparepart Baru</TableHead>
                <TableHead>Catatan</TableHead>
                <TableHead>User</TableHead>
                <TableHead align="center">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginated.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>{formatDate(r.replacement_date)}</TableCell>
                  <TableCell><span className="font-medium">{r.vehicle?.police_number || '-'}</span></TableCell>
                  <TableCell>{r.old_sparepart ? <Badge variant="default">{r.old_sparepart.name}</Badge> : '-'}</TableCell>
                  <TableCell><Badge variant="success">{r.new_sparepart?.name || '-'}</Badge></TableCell>
                  <TableCell className="max-w-xs truncate">{r.notes || '-'}</TableCell>
                  <TableCell>{r.created_by_user?.full_name || '-'}</TableCell>
                  <TableCell align="center">
                    <div className="flex items-center justify-center gap-1">
                      <Button variant="ghost" size="sm" onClick={() => { setEditing(r); setShowModal(true); }}><Edit2 className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="sm" onClick={() => { setDeleteTarget(r); setDeleteError(null); }}><Trash2 className="w-4 h-4 text-red-500" /></Button>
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
          icon={<Replace className="w-8 h-8" />}
          title="Tidak ada riwayat penggantian"
          description="Belum ada data penggantian sparepart"
          action={<Button onClick={() => { setEditing(null); setShowModal(true); }}><Plus className="w-4 h-4 mr-2" /> Tambah Data</Button>}
        />
      )}

      {showModal && (
        <ReplacementFormModal
          isOpen={showModal}
          onClose={() => { setShowModal(false); setEditing(null); }}
          editing={editing}
          vehicles={vehicles || []}
          spareparts={spareparts || []}
          onSave={handleSave}
          isLoading={createMutation.isPending || updateMutation.isPending}
        />
      )}

      <Modal isOpen={!!deleteTarget} onClose={() => { setDeleteTarget(null); setDeleteError(null); }} title="Hapus Riwayat Penggantian" size="sm">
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

interface ReplacementFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editing: SparepartReplacementHistory | null;
  vehicles: { id: string; police_number: string }[];
  spareparts: { id: string; code: string; name: string }[];
  onSave: (data: Partial<SparepartReplacementHistory>) => void;
  isLoading?: boolean;
}

function ReplacementFormModal({ isOpen, onClose, editing, vehicles, spareparts, onSave, isLoading }: ReplacementFormModalProps) {
  const [formData, setFormData] = useState({
    vehicle_id: editing?.vehicle_id || '',
    old_sparepart_id: editing?.old_sparepart_id || '',
    new_sparepart_id: editing?.new_sparepart_id || '',
    replacement_date: editing?.replacement_date || new Date().toISOString().split('T')[0],
    notes: editing?.notes || '',
  });
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!formData.vehicle_id) { setError('Pilih kendaraan'); return; }
    if (!formData.new_sparepart_id) { setError('Pilih sparepart baru'); return; }

    onSave({
      vehicle_id: formData.vehicle_id,
      old_sparepart_id: formData.old_sparepart_id || null,
      new_sparepart_id: formData.new_sparepart_id,
      replacement_date: formData.replacement_date,
      notes: formData.notes || null,
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={editing ? 'Edit Riwayat Penggantian' : 'Tambah Riwayat Penggantian'} size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <Alert variant="error">{error}</Alert>}
        <Select label="Kendaraan" options={[{ value: '', label: 'Pilih Kendaraan' }, ...vehicles.map((v) => ({ value: v.id, label: v.police_number }))]} value={formData.vehicle_id} onChange={(e) => setFormData({ ...formData, vehicle_id: e.target.value })} />
        <div className="grid grid-cols-2 gap-4">
          <Select label="Sparepart Lama" options={[{ value: '', label: 'Tidak Ada' }, ...spareparts.map((s) => ({ value: s.id, label: `${s.code} - ${s.name}` }))]} value={formData.old_sparepart_id} onChange={(e) => setFormData({ ...formData, old_sparepart_id: e.target.value })} />
          <Select label="Sparepart Baru" options={[{ value: '', label: 'Pilih Sparepart' }, ...spareparts.map((s) => ({ value: s.id, label: `${s.code} - ${s.name}` }))]} value={formData.new_sparepart_id} onChange={(e) => setFormData({ ...formData, new_sparepart_id: e.target.value })} />
        </div>
        <Input label="Tanggal Penggantian" type="date" value={formData.replacement_date} onChange={(e) => setFormData({ ...formData, replacement_date: e.target.value })} />
        <Input label="Catatan" value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Batal</Button>
          <Button type="submit" isLoading={isLoading}>{editing ? 'Simpan Perubahan' : 'Tambah Data'}</Button>
        </div>
      </form>
    </Modal>
  );
}
