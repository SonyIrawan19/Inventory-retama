import { useState } from 'react';
import { Plus, Trash2, DollarSign, Edit2, Pencil } from 'lucide-react';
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
  useExpensesTruck,
  useCreateExpenseTruck,
  useUpdateExpenseTruck,
  useDeleteExpenseTruck,
  useVehicles,
  useDrivers,
  useTruckTypes,
} from '../../hooks';
import { formatCurrency, formatDate, canEdit, canDelete, canCreate } from '../../lib/utils';
import { useAuthStore } from '../../stores/authStore';
import type { ExpenseTruck } from '../../types/database';

const EXPENSE_TYPES = [
  'Oli',
  'Ban',
  'Kampas Rem',
  'Sparepart',
  'Solar',
  'Tol',
  'Parkir',
  'Servis',
  'Lainnya',
];

export function ExpensesTruckPage() {
  const user = useAuthStore((s) => s.user);
  const role = user?.role;

  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [filterExpenseType, setFilterExpenseType] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const [editTarget, setEditTarget] = useState<ExpenseTruck | null>(null);
  const itemsPerPage = 10;

  const { data: expenses, isLoading } = useExpensesTruck({
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    expenseType: filterExpenseType || undefined,
  });
  const { data: vehicles } = useVehicles();
  const { data: drivers } = useDrivers();
  const { data: truckTypes } = useTruckTypes();

  const createMutation = useCreateExpenseTruck();
  const updateMutation = useUpdateExpenseTruck();
  const deleteMutation = useDeleteExpenseTruck();

  const filtered = expenses?.filter((e) => {
    const matchSearch =
      e.invoice_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.vehicle?.police_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.driver?.name?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchSearch;
  });

  const totalPages = Math.ceil((filtered?.length || 0) / itemsPerPage);
  const paginated = filtered?.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const totalAmount = filtered?.reduce((sum, e) => sum + Number(e.amount || 0), 0) || 0;

  const handleDelete = async (id: string) => {
    await deleteMutation.mutateAsync(id);
    setShowDeleteConfirm(null);
  };

  if (isLoading) {
    return <Loading text="Memuat data pengeluaran..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            Pengeluaran Per Truck
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            Catat pengeluaran operasional per kendaraan
          </p>
        </div>
        {canCreate(role, 'transaction') && (
          <Button onClick={() => setShowModal(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Tambah Pengeluaran
          </Button>
        )}
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <Input
                placeholder="Cari nomor nota, polisi, atau sopir..."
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
          </div>
          <div className="mt-4">
            <Select
              options={[{ value: '', label: 'Semua Jenis Pengeluaran' }, ...EXPENSE_TYPES.map((t) => ({ value: t, label: t }))]}
              value={filterExpenseType}
              onChange={(e) => setFilterExpenseType(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20">
                <DollarSign className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Total Pengeluaran (Filter)</p>
                <p className="text-xl font-bold text-gray-900 dark:text-gray-100">
                  {formatCurrency(totalAmount)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-700">
                <DollarSign className="w-6 h-6 text-gray-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Jumlah Transaksi</p>
                <p className="text-xl font-bold text-gray-900 dark:text-gray-100">
                  {filtered?.length || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {paginated && paginated.length > 0 ? (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nomor Nota</TableHead>
                <TableHead>Tanggal</TableHead>
                <TableHead>Nomor Polisi</TableHead>
                <TableHead>Sopir</TableHead>
                <TableHead>Jenis Truck</TableHead>
                <TableHead>Jenis Pengeluaran</TableHead>
                <TableHead align="right">Nominal</TableHead>
                <TableHead align="center">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginated.map((e) => (
                <TableRow key={e.id}>
                  <TableCell>
                    <span className="font-mono text-sm">{e.invoice_number}</span>
                  </TableCell>
                  <TableCell>{formatDate(e.date)}</TableCell>
                  <TableCell>
                    <span className="font-medium">{e.vehicle?.police_number || '-'}</span>
                  </TableCell>
                  <TableCell>{e.driver?.name || '-'}</TableCell>
                  <TableCell>
                    <Badge variant="info">{e.truck_type?.name || '-'}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="default">{e.expense_type}</Badge>
                  </TableCell>
                  <TableCell align="right" className="font-medium">
                    {formatCurrency(e.amount)}
                  </TableCell>
                  <TableCell align="center">
                    <div className="flex items-center justify-center gap-1">
                      {canEdit(role, 'transaction') && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditTarget(e)}
                        >
                          <Pencil className="w-4 h-4 text-blue-500" />
                        </Button>
                      )}
                      {canDelete(role, 'transaction') && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowDeleteConfirm(e.id)}
                        >
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {totalPages > 1 && (
            <div className="p-4 border-t border-gray-200 dark:border-gray-700">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
              />
            </div>
          )}
        </Card>
      ) : (
        <EmptyState
          icon={<DollarSign className="w-8 h-8" />}
          title="Tidak ada data pengeluaran"
          description="Tambahkan pengeluaran per truck untuk memulai"
          action={
            canCreate(role, 'transaction') ? (
              <Button onClick={() => setShowModal(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Tambah Pengeluaran
              </Button>
            ) : undefined
          }
        />
      )}

      <ExpenseTruckFormModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        vehicles={vehicles || []}
        drivers={drivers || []}
        truckTypes={truckTypes || []}
        onSave={async (data) => {
          await createMutation.mutateAsync(data);
          setShowModal(false);
        }}
        isLoading={createMutation.isPending}
      />

      <ExpenseTruckFormModal
        key={editTarget?.id ?? 'edit'}
        isOpen={!!editTarget}
        onClose={() => setEditTarget(null)}
        vehicles={vehicles || []}
        drivers={drivers || []}
        truckTypes={truckTypes || []}
        editData={editTarget}
        onSave={async (formData) => {
          if (!editTarget) return;
          await updateMutation.mutateAsync({
            id: editTarget.id,
            data: {
              ...formData,
              amount: Number(formData.amount),
              vehicle_id: formData.vehicle_id || null,
              driver_id: formData.driver_id || null,
              truck_type_id: formData.truck_type_id || null,
              notes: formData.notes || null,
            },
          });
          setEditTarget(null);
        }}
        isLoading={updateMutation.isPending}
      />

      <Modal
        isOpen={!!showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(null)}
        title="Hapus Pengeluaran"
        size="sm"
      >
        <div className="space-y-4">
          <Alert variant="warning">
            Data pengeluaran yang dihapus tidak dapat dikembalikan.
          </Alert>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowDeleteConfirm(null)}>
              Batal
            </Button>
            <Button
              variant="danger"
              onClick={() => showDeleteConfirm && handleDelete(showDeleteConfirm)}
              isLoading={deleteMutation.isPending}
            >
              Hapus
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

interface ExpenseTruckFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  vehicles: { id: string; police_number: string; truck_type_id: string | null; driver_id: string | null; truck_type?: { name: string } | null; driver?: { name: string } | null }[];
  drivers: { id: string; name: string }[];
  truckTypes: { id: string; name: string }[];
  onSave: (data: Partial<{ invoice_number: string; date: string; vehicle_id: string | null; driver_id: string | null; truck_type_id: string | null; expense_type: string; amount: number; notes: string | null }>) => void;
  isLoading?: boolean;
  editData?: ExpenseTruck | null;
}

function ExpenseTruckFormModal({
  isOpen,
  onClose,
  vehicles,
  drivers,
  truckTypes,
  onSave,
  isLoading,
  editData,
}: ExpenseTruckFormModalProps) {
  const [formData, setFormData] = useState(
    editData
      ? {
          invoice_number: editData.invoice_number || `EXP-${Date.now().toString().slice(-6)}`,
          date: editData.date || new Date().toISOString().split('T')[0],
          vehicle_id: editData.vehicle_id || '',
          driver_id: editData.driver_id || '',
          truck_type_id: editData.truck_type_id || '',
          expense_type: editData.expense_type || 'Oli',
          amount: Number(editData.amount) || 0,
          notes: editData.notes || '',
        }
      : {
          invoice_number: `EXP-${Date.now().toString().slice(-6)}`,
          date: new Date().toISOString().split('T')[0],
          vehicle_id: '',
          driver_id: '',
          truck_type_id: '',
          expense_type: 'Oli',
          amount: 0,
          notes: '',
        },
  );

  const handleVehicleChange = (vehicleId: string) => {
    const v = vehicles.find((v) => v.id === vehicleId);
    setFormData({
      ...formData,
      vehicle_id: vehicleId,
      driver_id: v?.driver_id || '',
      truck_type_id: v?.truck_type_id || '',
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...formData,
      amount: Number(formData.amount),
      vehicle_id: formData.vehicle_id || null,
      driver_id: formData.driver_id || null,
      truck_type_id: formData.truck_type_id || null,
      notes: formData.notes || null,
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={editData ? 'Edit Pengeluaran Per Truck' : 'Tambah Pengeluaran Per Truck'} size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Nomor Nota"
            value={formData.invoice_number}
            onChange={(e) => setFormData({ ...formData, invoice_number: e.target.value })}
            required
          />
          <Input
            label="Tanggal"
            type="date"
            value={formData.date}
            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
            required
          />
        </div>

        <Select
          label="Nomor Polisi (Kendaraan)"
          options={[
            { value: '', label: 'Pilih Kendaraan' },
            ...vehicles.map((v) => ({ value: v.id, label: v.police_number })),
          ]}
          value={formData.vehicle_id}
          onChange={(e) => handleVehicleChange(e.target.value)}
        />

        <div className="grid grid-cols-2 gap-4">
          <Select
            label="Nama Sopir"
            options={[
              { value: '', label: 'Pilih Sopir' },
              ...drivers.map((d) => ({ value: d.id, label: d.name })),
            ]}
            value={formData.driver_id}
            onChange={(e) => setFormData({ ...formData, driver_id: e.target.value })}
          />
          <Select
            label="Jenis Truck"
            options={[
              { value: '', label: 'Pilih Jenis Truck' },
              ...truckTypes.map((t) => ({ value: t.id, label: t.name })),
            ]}
            value={formData.truck_type_id}
            onChange={(e) => setFormData({ ...formData, truck_type_id: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Select
            label="Jenis Pengeluaran"
            options={EXPENSE_TYPES.map((t) => ({ value: t, label: t }))}
            value={formData.expense_type}
            onChange={(e) => setFormData({ ...formData, expense_type: e.target.value })}
          />
          <Input
            label="Nominal"
            type="number"
            min={0}
            value={formData.amount}
            onChange={(e) => setFormData({ ...formData, amount: Number(e.target.value) })}
            required
          />
        </div>

        <Input
          label="Keterangan"
          value={formData.notes}
          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
        />

        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" isLoading={isLoading}>
            {editData ? 'Update Pengeluaran' : 'Simpan Pengeluaran'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
