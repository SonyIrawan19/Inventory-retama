import { useState, useEffect } from 'react';
import { Plus, FileOutput, Package, DollarSign, Pencil, Trash2, Truck, User, Download, FileSpreadsheet } from 'lucide-react';
import {
  Card,
  CardContent,
  Button,
  Input,
  Select,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  Modal,
  Loading,
  EmptyState,
  Alert,
  SearchableSelect,
} from '../../components/ui';
import {
  useStockOut,
  useCreateStockOut,
  useUpdateStockOut,
  useDeleteStockOut,
  useSpareparts,
  useUsers,
  useVehicles,
  useDrivers,
  useAuth,
  useSparepartTypes,
} from '../../hooks';
import { useToast } from '../../stores/toastStore';
import { formatCurrency, formatDate, canEdit, canDelete, canCreate } from '../../lib/utils';
import { exportToCSV, exportToExcel } from '../../lib/exportUtils';
import type { StockOut } from '../../types/database';

type FormMode = 'create' | 'edit';

export function StockOutPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [editTarget, setEditTarget] = useState<StockOut | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StockOut | null>(null);
  const [filterSparepartType, setFilterSparepartType] = useState('');
  const { user } = useAuth();
  const role = user?.role;
  const toast = useToast();

  const { data: stockOut, isLoading } = useStockOut({ startDate, endDate });
  const { data: spareparts } = useSpareparts();
  const { data: users } = useUsers();
  const { data: vehicles } = useVehicles();
  const { data: drivers } = useDrivers();
  const { data: sparepartTypes } = useSparepartTypes();
  const createMutation = useCreateStockOut();
  const updateMutation = useUpdateStockOut();
  const deleteMutation = useDeleteStockOut();

  const filteredData = (stockOut || []).filter(
    (item) =>
      item.sparepart?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.sparepart?.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.destination?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.requester?.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.vehicle?.police_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.driver?.name?.toLowerCase().includes(searchQuery.toLowerCase())
  ).filter((item) => !filterSparepartType || item.sparepart?.sparepart_type_id === filterSparepartType);

  const totalItems = filteredData.reduce((sum, item) => sum + item.quantity, 0);
  const totalValue = filteredData.reduce(
    (sum, item) => sum + item.quantity * (item.sparepart?.sell_price || 0),
    0
  );

  const handleCreate = () => {
    setEditTarget(null);
    setShowModal(true);
  };

  const handleEdit = (item: StockOut) => {
    setEditTarget(item);
    setShowModal(true);
  };

  const handleDelete = (item: StockOut) => {
    setDeleteTarget(item);
    setShowDeleteModal(true);
  };

  const handleSave = async (data: any) => {
    try {
      if (editTarget) {
        await updateMutation.mutateAsync({ ...data, id: editTarget.id });
        toast.success('Barang keluar berhasil diperbarui.');
      } else {
        await createMutation.mutateAsync(data);
        toast.success('Barang keluar berhasil disimpan. Stok telah dikurangi.');
      }
      setShowModal(false);
    } catch (error: any) {
      toast.error(error.message || 'Gagal menyimpan barang keluar');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      toast.success('Barang keluar berhasil dihapus. Stok telah dikembalikan.');
      setShowDeleteModal(false);
      setDeleteTarget(null);
    } catch (error: any) {
      toast.error(error.message || 'Gagal menghapus barang keluar');
    }
  };

  if (isLoading) {
    return <Loading text="Memuat data barang keluar..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Barang Keluar</h1>
          <p className="text-gray-500 dark:text-gray-400">Kelola transaksi barang keluar</p>
        </div>
        {canCreate(role, 'transaction') && (
          <Button onClick={handleCreate}>
            <Plus className="w-4 h-4 mr-2" />
            Tambah Barang Keluar
          </Button>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/20">
                <FileOutput className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Total Transaksi</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {filteredData.length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20">
                <Package className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Total Item</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {totalItems.toLocaleString()}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-lg bg-yellow-50 dark:bg-yellow-900/20">
                <DollarSign className="w-6 h-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Total Nilai</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {formatCurrency(totalValue)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <Input
                placeholder="Cari sparepart, tujuan, nopol, atau supir..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
            <Select
              options={[{ value: '', label: 'Semua Jenis Sparepart' }, ...(sparepartTypes?.map((t) => ({ value: t.id, label: t.name })) || [])]}
              value={filterSparepartType}
              onChange={(e) => setFilterSparepartType(e.target.value)}
            />
          </div>
          <div className="flex gap-2 mt-3">
            <Button variant="outline" size="sm" onClick={() => {
              if (!filteredData.length) return;
              const headers = ['Tanggal', 'Sparepart', 'Kode', 'Jumlah', 'Tujuan', 'Kendaraan', 'Sopir', 'User'];
              const rows = filteredData.map((r) => [formatDate(r.date), r.sparepart?.name || '-', r.sparepart?.code || '-', r.quantity, r.destination || '-', r.vehicle?.police_number || '-', r.driver?.name || '-', r.requester?.full_name || '-']);
              exportToExcel('barang-keluar', headers, rows);
            }}>
              <FileSpreadsheet className="w-4 h-4 mr-1" /> Export Excel
            </Button>
            <Button variant="outline" size="sm" onClick={() => {
              if (!filteredData.length) return;
              const headers = ['Tanggal', 'Sparepart', 'Kode', 'Jumlah', 'Tujuan', 'Kendaraan', 'Sopir', 'User'];
              const rows = filteredData.map((r) => [formatDate(r.date), r.sparepart?.name || '-', r.sparepart?.code || '-', r.quantity, r.destination || '-', r.vehicle?.police_number || '-', r.driver?.name || '-', r.requester?.full_name || '-']);
              exportToCSV('barang-keluar', headers, rows);
            }}>
              <Download className="w-4 h-4 mr-1" /> Export CSV
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      {filteredData.length > 0 ? (
        <Card>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>No. Transaksi</TableHead>
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Sparepart</TableHead>
                  <TableHead align="right">Jumlah</TableHead>
                  <TableHead align="right">Nominal</TableHead>
                  <TableHead>Pemohon</TableHead>
                  <TableHead>Nopol</TableHead>
                  <TableHead>Supir</TableHead>
                  <TableHead>Tujuan</TableHead>
                  <TableHead align="center">Aksi</TableHead>
                                  </TableRow>
              </TableHeader>
             <TableBody>
              {filteredData.map((item, idx) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <span className="font-mono text-xs text-gray-600 dark:text-gray-400">
                      OUT-{String(stockOut!.length - idx).padStart(4, '0')}
                    </span>
                  </TableCell>

                  <TableCell>{formatDate(item.date)}</TableCell>

                  <TableCell>
                    <div>
                      <p className="font-medium">{item.sparepart?.name}</p>
                      <p className="text-xs text-gray-500">{item.sparepart?.code}</p>
                    </div>
                  </TableCell>

                  <TableCell align="right">
                    {item.quantity} {item.sparepart?.unit}
                  </TableCell>

                  <TableCell align="right" className="font-medium text-green-600">
                    {formatCurrency(
                      item.quantity * (item.sparepart?.sell_price || 0)
                    )}
                  </TableCell>

                  <TableCell>{item.requester?.full_name || '-'}</TableCell>

                  <TableCell>{item.vehicle?.police_number || '-'}</TableCell>

                  <TableCell>{item.driver?.name || '-'}</TableCell>

                  <TableCell>{item.destination || '-'}</TableCell>

                  <TableCell align="center">
                    {(user?.role === 'owner' || user?.role === 'admin') && (
                      <div className="flex items-center justify-center gap-1">
                        {canEdit(role, 'transaction') && (
                          <button
                            onClick={() => handleEdit(item)}
                            className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                            title="Edit"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        )}

                        {canDelete(role, 'transaction') && (
                          <button
                            onClick={() => handleDelete(item)}
                            className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                            title="Hapus"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            </Table>
          </div>
        </Card>
      ) : (
        <Card>
          <EmptyState
            icon={<FileOutput className="w-8 h-8" />}
            title="Tidak ada data barang keluar"
            description="Tambahkan transaksi barang keluar baru"
          />
        </Card>
      )}

      <StockOutFormModal
        isOpen={showModal}
        mode={editTarget ? 'edit' : 'create'}
        editData={editTarget}
        onClose={() => {
          setShowModal(false);
          setEditTarget(null);
        }}
        onSave={handleSave}
        spareparts={spareparts || []}
        users={users || []}
        vehicles={vehicles || []}
        drivers={drivers || []}
        currentUser={user}
        isLoading={createMutation.isPending || updateMutation.isPending}
      />

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Konfirmasi Hapus"
        size="sm"
      >
        <div className="space-y-4">
          <Alert variant="error">
            Yakin ingin menghapus transaksi barang keluar ini? Stok akan dikembalikan.
          </Alert>
          {deleteTarget && (
            <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg text-sm space-y-1">
              <div className="flex justify-between">
                <span className="text-gray-500">Sparepart:</span>
                <span className="font-medium">{deleteTarget.sparepart?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Jumlah:</span>
                <span className="font-medium">{deleteTarget.quantity} {deleteTarget.sparepart?.unit}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Tanggal:</span>
                <span className="font-medium">{formatDate(deleteTarget.date)}</span>
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowDeleteModal(false)}>
              Batal
            </Button>
            <Button
              type="button"
              variant="danger"
              isLoading={deleteMutation.isPending}
              onClick={handleConfirmDelete}
            >
              Hapus
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

interface StockOutFormModalProps {
  isOpen: boolean;
  mode: FormMode;
  editData: StockOut | null;
  onClose: () => void;
  onSave: (data: any) => void;

  spareparts: {
    id: string;
    name: string;
    code: string;
    sell_price: number;
    current_stock: number;
    unit: string;
  }[];

  users: {
    id: string;
    full_name: string;
  }[];

  vehicles: {
    id: string;
    police_number: string;
    truck_brand: string | null;
  }[];

  drivers: {
    id: string;
    name: string;
  }[];

  currentUser: {
    id: string;
    full_name: string;
  } | null;

  isLoading?: boolean;
}

function StockOutFormModal({
  isOpen,
  mode,
  editData,
  onClose,
  onSave,
  spareparts,
  users,
  vehicles,
  drivers,
  currentUser,
  isLoading,
}: StockOutFormModalProps) {
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    sparepart_id: '',
    quantity: 1,
    requester_id: '',
    destination: '',
    purpose: '',
    notes: '',
    vehicle_id: '',
    driver_id: '',
  });

  useEffect(() => {
    if (isOpen) {
      if (mode === 'edit' && editData) {
        setFormData({
          date: editData.date || new Date().toISOString().split('T')[0],
          sparepart_id: editData.sparepart_id || '',
          quantity: editData.quantity || 1,
          requester_id: editData.requester_id || '',
          destination: editData.destination || '',
          purpose: editData.purpose || '',
          notes: editData.notes || '',
          vehicle_id: editData.vehicle_id || '',
          driver_id: editData.driver_id || '',
        });
      } else {
        setFormData({
          date: new Date().toISOString().split('T')[0],
          sparepart_id: '',
          quantity: 1,
          requester_id: currentUser?.id || '',
          destination: '',
          purpose: '',
          notes: '',
          vehicle_id: '',
          driver_id: '',
        });
      }
    }
  }, [isOpen, mode, editData, currentUser]);

  const selectedSparepart = spareparts.find((s) => s.id === formData.sparepart_id);
  const isOverStock = mode === 'create' && !!selectedSparepart && formData.quantity > selectedSparepart.current_stock;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const quantity = Number(
      String(formData.quantity).replace(',', '.')
    );

    if (
      !formData.sparepart_id ||
      isNaN(quantity) ||
      quantity <= 0 ||
      (selectedSparepart && quantity > selectedSparepart.current_stock)
    ) {
      return;
    }

    onSave({
      ...formData,
      quantity,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={mode === 'edit' ? 'Edit Barang Keluar' : 'Tambah Barang Keluar'}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Tanggal"
          type="date"
          value={formData.date}
          onChange={(e) => setFormData({ ...formData, date: e.target.value })}
          required
        />

        <SearchableSelect
          label="Sparepart"
          options={spareparts.map((s) => ({
            value: s.id,
            label: `${s.code} - ${s.name} (Stok: ${s.current_stock} ${s.unit})`,
          }))}
          value={formData.sparepart_id}
          onChange={(val) => setFormData({ ...formData, sparepart_id: val, quantity: 1 })}
          placeholder="Cari dan pilih sparepart..."
          searchPlaceholder="Ketik kode atau nama barang..."
          required
        />

        {selectedSparepart && (
          <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg text-sm space-y-1">
            <div className="flex justify-between">
              <span className="text-gray-500">Stok Tersedia:</span>
              <span className="font-medium text-gray-900 dark:text-gray-100">
                {selectedSparepart.current_stock} {selectedSparepart.unit}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Harga Jual:</span>
              <span className="font-medium text-gray-900 dark:text-gray-100">
                {formatCurrency(selectedSparepart.sell_price)}
              </span>
            </div>
          </div>
        )}

        {isOverStock && (
          <Alert variant="error">
            Jumlah melebihi stok tersedia! Stok saat ini: {selectedSparepart?.current_stock} {selectedSparepart?.unit}
          </Alert>
        )}

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Jumlah"
            type="text"
            inputMode="decimal"
            value={String(formData.quantity).replace('.', ',')}
            onChange={(e) => {
              const value = e.target.value;

              // Hanya izinkan angka, koma, dan titik
              if (/^\d*[,.]?\d*$/.test(value)) {
                setFormData({
                  ...formData,
                  quantity: value as any,
                });
              }
            }}
            placeholder="Contoh: 1,5"
            required
          />
          <Select
            label="Pemohon"
            options={[
              { value: '', label: 'Pilih Pemohon' },
              ...users.map((u) => ({ value: u.id, label: u.full_name })),
            ]}
            value={formData.requester_id}
            onChange={(e) => setFormData({ ...formData, requester_id: e.target.value })}
          />
        </div>

        {/* Vehicle & Driver */}
        <div className="grid grid-cols-2 gap-4">
          <Select
            label="Nopol / Kendaraan"
            options={[
              { value: '', label: 'Pilih Kendaraan' },
              ...vehicles.map((v) => ({
                value: v.id,
                label: `${v.police_number} - ${v.truck_brand || ''}`,
              })),
            ]}
            value={formData.vehicle_id}
            onChange={(e) => setFormData({ ...formData, vehicle_id: e.target.value })}
          />
          <Select
            label="Supir"
            options={[
              { value: '', label: 'Pilih Supir' },
              ...drivers.map((d) => ({ value: d.id, label: d.name })),
            ]}
            value={formData.driver_id}
            onChange={(e) => setFormData({ ...formData, driver_id: e.target.value })}
          />
        </div>

        <Input
          label="Tujuan"
          value={formData.destination}
          onChange={(e) => setFormData({ ...formData, destination: e.target.value })}
          placeholder="Contoh: Bengkel A, Cabang X"
        />

        <Input
          label="Keperluan"
          value={formData.purpose}
          onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
          placeholder="Contoh: Perbaikan mesin, Penggantian unit"
        />

        <Input
          label="Catatan"
          value={formData.notes}
          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          placeholder="Catatan tambahan (opsional)"
        />

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button
            type="submit"
            isLoading={isLoading}
            disabled={isOverStock || !formData.sparepart_id}
          >
            {mode === 'edit' ? 'Perbarui' : 'Simpan'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
