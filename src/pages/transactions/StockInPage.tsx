import { useState, useEffect } from 'react';
import { Plus, Search, FileInput, Calendar, Pencil, Trash2, Truck, User, Download, FileSpreadsheet } from 'lucide-react';
import {
  Card,
  CardContent,
  Button,
  Input,
  SearchableSelect,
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
} from '../../components/ui';
import {
  useStockIn,
  useCreateStockIn,
  useUpdateStockIn,
  useDeleteStockIn,
  useSuppliers,
  useSpareparts,
  useVehicles,
  useDrivers,
  useAuth,
  useSparepartTypes,
} from '../../hooks';
import { useToast } from '../../stores/toastStore';
import { formatCurrency, formatDate, canEdit, canDelete, canCreate } from '../../lib/utils';
import { exportToCSV, exportToExcel } from '../../lib/exportUtils';
import type { StockIn } from '../../types/database';

type FormMode = 'create' | 'edit';

export function StockInPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [editTarget, setEditTarget] = useState<StockIn | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StockIn | null>(null);
  const [filterSparepartType, setFilterSparepartType] = useState('');
  const { user } = useAuth();
  const role = user?.role;
  const toast = useToast();

  const { data: stockIn, isLoading } = useStockIn({ startDate, endDate });
  const { data: suppliers } = useSuppliers();
  const { data: spareparts } = useSpareparts();
  const { data: vehicles } = useVehicles();
  const { data: drivers } = useDrivers();
  const { data: sparepartTypes } = useSparepartTypes();
  const createMutation = useCreateStockIn();
  const updateMutation = useUpdateStockIn();
  const deleteMutation = useDeleteStockIn();

  const filteredData = (stockIn || []).filter(
    (item) =>
      item.sparepart?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.invoice_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.supplier?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.vehicle?.police_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.driver?.name?.toLowerCase().includes(searchQuery.toLowerCase())
  ).filter((item) => !filterSparepartType || item.sparepart?.sparepart_type_id === filterSparepartType);

  const totalValue = filteredData.reduce((sum, item) => sum + item.quantity * item.buy_price, 0) || 0;
  const totalItems = filteredData.reduce((sum, item) => sum + item.quantity, 0) || 0;

  const handleCreate = () => {
    setEditTarget(null);
    setShowModal(true);
  };

  const handleEdit = (item: StockIn) => {
    setEditTarget(item);
    setShowModal(true);
  };

  const handleDelete = (item: StockIn) => {
    setDeleteTarget(item);
    setShowDeleteModal(true);
  };

  const handleSave = async (data: any) => {
    try {
      if (editTarget) {
        await updateMutation.mutateAsync({ ...data, id: editTarget.id });
        toast.success('Barang masuk berhasil diperbarui.');
      } else {
        await createMutation.mutateAsync({ ...data, created_by: user?.id });
        toast.success('Barang masuk berhasil disimpan. Stok telah ditambahkan.');
      }
      setShowModal(false);
    } catch (error: any) {
      toast.error(error.message || 'Gagal menyimpan barang masuk');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      toast.success('Barang masuk berhasil dihapus. Stok telah dikurangi.');
      setShowDeleteModal(false);
      setDeleteTarget(null);
    } catch (error: any) {
      toast.error(error.message || 'Gagal menghapus barang masuk');
    }
  };

  if (isLoading) {
    return <Loading text="Memuat data barang masuk..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            Barang Masuk
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            Kelola transaksi barang masuk
          </p>
        </div>
        {canCreate(role, 'transaction') && (
          <Button onClick={handleCreate}>
            <Plus className="w-4 h-4 mr-2" />
            Tambah Barang Masuk
          </Button>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-lg bg-green-50 dark:bg-green-900/20">
                <FileInput className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Total Transaksi
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {filteredData.length || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20">
                <Calendar className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Total Item
                </p>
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
                <FileInput className="w-6 h-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Total Nilai
                </p>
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
                placeholder="Cari sparepart, supplier, nopol, atau nomor faktur..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              placeholder="Tanggal Mulai"
            />
            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              placeholder="Tanggal Akhir"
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
              const headers = ['Tanggal', 'Nomor Faktur', 'Sparepart', 'Kode', 'Jumlah', 'Harga Beli', 'Supplier', 'Kendaraan', 'Sopir', 'User'];
              const rows = filteredData.map((r) => [formatDate(r.date), r.invoice_number || '-', r.sparepart?.name || '-', r.sparepart?.code || '-', r.quantity, formatCurrency(r.buy_price || 0), r.supplier?.name || '-', r.vehicle?.police_number || '-', r.driver?.name || '-', r.created_by_user?.full_name || '-']);
              exportToExcel('barang-masuk', headers, rows);
            }}>
              <FileSpreadsheet className="w-4 h-4 mr-1" /> Export Excel
            </Button>
            <Button variant="outline" size="sm" onClick={() => {
              if (!filteredData.length) return;
              const headers = ['Tanggal', 'Nomor Faktur', 'Sparepart', 'Kode', 'Jumlah', 'Harga Beli', 'Supplier', 'Kendaraan', 'Sopir', 'User'];
              const rows = filteredData.map((r) => [formatDate(r.date), r.invoice_number || '-', r.sparepart?.name || '-', r.sparepart?.code || '-', r.quantity, formatCurrency(r.buy_price || 0), r.supplier?.name || '-', r.vehicle?.police_number || '-', r.driver?.name || '-', r.created_by_user?.full_name || '-']);
              exportToCSV('barang-masuk', headers, rows);
            }}>
              <Download className="w-4 h-4 mr-1" /> Export CSV
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      {filteredData && filteredData.length > 0 ? (
        <Card>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Sparepart</TableHead>
                  <TableHead>Supplier</TableHead>
                  <TableHead align="right">Jumlah</TableHead>
                  <TableHead align="right">Harga Beli</TableHead>
                  <TableHead align="right">Total</TableHead>
                  <TableHead>Nopol</TableHead>
                  <TableHead>Supir</TableHead>
                  <TableHead>No. Faktur</TableHead>
                  <TableHead align="center">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredData.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>{formatDate(item.date)}</TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{item.sparepart?.name}</p>
                        <p className="text-xs text-gray-500">{item.sparepart?.code}</p>
                      </div>
                    </TableCell>
                    <TableCell>{item.supplier?.name || '-'}</TableCell>
                    <TableCell align="right">
                      {item.quantity} {item.sparepart?.unit}
                    </TableCell>
                    <TableCell align="right">
                      {formatCurrency(item.buy_price)}
                    </TableCell>
                    <TableCell align="right" className="font-semibold">
                      {formatCurrency(item.quantity * item.buy_price)}
                    </TableCell>
                    <TableCell>{item.vehicle?.police_number || '-'}</TableCell>
                    <TableCell>{item.driver?.name || '-'}</TableCell>
                    <TableCell>
                      <span className="font-mono text-sm">
                        {item.invoice_number || '-'}
                      </span>
                    </TableCell>
                    <TableCell align="center">
                      {(canEdit(role, 'transaction') || canDelete(role, 'transaction')) && (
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
            icon={<FileInput className="w-8 h-8" />}
            title="Tidak ada data barang masuk"
            description="Tambahkan transaksi barang masuk baru"
          />
        </Card>
      )}

      <StockInFormModal
        isOpen={showModal}
        mode={editTarget ? 'edit' : 'create'}
        editData={editTarget}
        onClose={() => {
          setShowModal(false);
          setEditTarget(null);
        }}
        onSave={handleSave}
        suppliers={suppliers || []}
        spareparts={spareparts || []}
        vehicles={vehicles || []}
        drivers={drivers || []}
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
            Yakin ingin menghapus transaksi barang masuk ini? Stok akan dikurangi.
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

interface StockInFormModalProps {
  isOpen: boolean;
  mode: FormMode;
  editData: StockIn | null;
  onClose: () => void;
  onSave: (data: any) => void;
  suppliers: { id: string; name: string }[];
  spareparts: { id: string; name: string; code: string; buy_price: number; current_stock: number; unit: string }[];
  vehicles: { id: string; police_number: string; truck_brand: string }[];
  drivers: { id: string; name: string }[];
  isLoading?: boolean;
}

function StockInFormModal({
  isOpen,
  mode,
  editData,
  onClose,
  onSave,
  suppliers,
  spareparts,
  vehicles,
  drivers,
  isLoading,
}: StockInFormModalProps) {
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    supplier_id: '',
    sparepart_id: '',
    quantity: 1,
    buy_price: 0,
    invoice_number: '',
    notes: '',
    vehicle_id: '',
    driver_id: '',
  });

  useEffect(() => {
    if (isOpen) {
      if (mode === 'edit' && editData) {
        setFormData({
          date: editData.date || new Date().toISOString().split('T')[0],
          supplier_id: editData.supplier_id || '',
          sparepart_id: editData.sparepart_id || '',
          quantity: editData.quantity || 1,
          buy_price: editData.buy_price || 0,
          invoice_number: editData.invoice_number || '',
          notes: editData.notes || '',
          vehicle_id: editData.vehicle_id || '',
          driver_id: editData.driver_id || '',
        });
      } else {
        setFormData({
          date: new Date().toISOString().split('T')[0],
          supplier_id: '',
          sparepart_id: '',
          quantity: 1,
          buy_price: 0,
          invoice_number: '',
          notes: '',
          vehicle_id: '',
          driver_id: '',
        });
      }
    }
  }, [isOpen, mode, editData]);

  const selectedSparepart = spareparts.find((s) => s.id === formData.sparepart_id);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...formData,
      quantity: Number(formData.quantity),
      buy_price: Number(formData.buy_price),
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={mode === 'edit' ? 'Edit Barang Masuk' : 'Tambah Barang Masuk'}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Tanggal"
            type="date"
            value={formData.date}
            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
            required
          />
          <Select
            label="Supplier"
            options={[
              { value: '', label: 'Pilih Supplier' },
              ...suppliers.map((s) => ({ value: s.id, label: s.name })),
            ]}
            value={formData.supplier_id}
            onChange={(e) => setFormData({ ...formData, supplier_id: e.target.value })}
            required
          />
        </div>

        <SearchableSelect
          label="Sparepart"
          options={spareparts.map((s) => ({ value: s.id, label: `${s.code} - ${s.name}` }))}
          value={formData.sparepart_id}
          onChange={(val) => {
            const sparepart = spareparts.find((s) => s.id === val);
            setFormData({
              ...formData,
              sparepart_id: val,
              buy_price: sparepart?.buy_price || 0,
            });
          }}
          placeholder="Cari dan pilih sparepart..."
          searchPlaceholder="Ketik kode atau nama barang..."
          required
        />

        {selectedSparepart && (
          <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Stok Saat Ini:</span>
              <span className="font-medium">
                {selectedSparepart.current_stock} {selectedSparepart.unit}
              </span>
            </div>
          </div>
        )}

        <div className="grid grid-cols-3 gap-4">
          <Input
            label="Jumlah"
            type="number"
            min="1"
            value={formData.quantity}
            onChange={(e) => setFormData({ ...formData, quantity: Number(e.target.value) })}
            required
          />
          <Input
            label="Harga Beli"
            type="number"
            value={formData.buy_price}
            onChange={(e) => setFormData({ ...formData, buy_price: Number(e.target.value) })}
            required
          />
          <Input
            label="No. Faktur"
            value={formData.invoice_number}
            onChange={(e) => setFormData({ ...formData, invoice_number: e.target.value })}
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

        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-600 dark:text-gray-400">Total:</span>
            <span className="text-xl font-bold text-gray-900 dark:text-gray-100">
              {formatCurrency(formData.quantity * formData.buy_price)}
            </span>
          </div>
        </div>

        <Input
          label="Catatan"
          value={formData.notes}
          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          placeholder="Catatan tambahan (opsional)"
        />

        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" isLoading={isLoading} disabled={!formData.sparepart_id}>
            {mode === 'edit' ? 'Perbarui' : 'Simpan'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
