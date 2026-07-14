import { useState } from 'react';
import { Plus, Trash2, Building2, Pencil } from 'lucide-react';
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
  useExpensesOperational,
  useCreateExpenseOperational,
  useUpdateExpenseOperational,
  useDeleteExpenseOperational,
} from '../../hooks';
import { formatCurrency, formatDate, canEdit, canDelete, canCreate } from '../../lib/utils';
import { useAuthStore } from '../../stores/authStore';

const CATEGORIES = [
  'ATK',
  'Listrik',
  'Air',
  'Internet',
  'Konsumsi',
  'Operasional Kantor',
  'Lainnya',
];

export function ExpensesOperationalPage() {
  const user = useAuthStore((s) => s.user);
  const role = user?.role;
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editTarget, setEditTarget] = useState<typeof expenses[number] | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const itemsPerPage = 10;

  const { data: expenses, isLoading } = useExpensesOperational({
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    category: filterCategory || undefined,
  });

  const createMutation = useCreateExpenseOperational();
  const updateMutation = useUpdateExpenseOperational();
  const deleteMutation = useDeleteExpenseOperational();

  const filtered = expenses?.filter((e) =>
    e.invoice_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    e.category?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    e.notes?.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
            Pengeluaran Operasional
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            Catat pengeluaran operasional kantor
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
                placeholder="Cari nomor nota, kategori, atau keterangan..."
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
              options={[{ value: '', label: 'Semua Kategori' }, ...CATEGORIES.map((c) => ({ value: c, label: c }))]}
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20">
              <Building2 className="w-6 h-6 text-blue-600" />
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

      {paginated && paginated.length > 0 ? (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nomor Nota</TableHead>
                <TableHead>Tanggal</TableHead>
                <TableHead>Kategori</TableHead>
                <TableHead align="right">Nominal</TableHead>
                <TableHead>Keterangan</TableHead>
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
                    <Badge variant="info">{e.category}</Badge>
                  </TableCell>
                  <TableCell align="right" className="font-medium">
                    {formatCurrency(e.amount)}
                  </TableCell>
                  <TableCell>{e.notes || '-'}</TableCell>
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
          icon={<Building2 className="w-8 h-8" />}
          title="Tidak ada data pengeluaran"
          description="Tambahkan pengeluaran operasional untuk memulai"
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

      <ExpenseOperationalFormModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onSave={async (data) => {
          await createMutation.mutateAsync(data);
          setShowModal(false);
        }}
        isLoading={createMutation.isPending}
      />

      <ExpenseOperationalFormModal
        isOpen={!!editTarget}
        editData={editTarget}
        onClose={() => setEditTarget(null)}
        onSave={async (data) => {
          if (editTarget) {
            await updateMutation.mutateAsync({
              id: editTarget.id,
              data: { ...data, amount: Number(data.amount), notes: data.notes || null },
            });
            setEditTarget(null);
          }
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

interface ExpenseOperationalFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<{ invoice_number: string; date: string; category: string; amount: number; notes: string | null }>) => void;
  isLoading?: boolean;
  editData?: typeof expenses[number] | null;
}

function ExpenseOperationalFormModal({
  isOpen,
  onClose,
  onSave,
  isLoading,
  editData,
}: ExpenseOperationalFormModalProps) {
  const [formData, setFormData] = useState(
    editData
      ? {
          invoice_number: editData.invoice_number,
          date: editData.date,
          category: editData.category,
          amount: editData.amount,
          notes: editData.notes ?? '',
        }
      : {
          invoice_number: `OPS-${Date.now().toString().slice(-6)}`,
          date: new Date().toISOString().split('T')[0],
          category: 'ATK',
          amount: 0,
          notes: '',
        }
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...formData,
      amount: Number(formData.amount),
      notes: formData.notes || null,
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={editData ? 'Edit Pengeluaran Operasional' : 'Tambah Pengeluaran Operasional'}>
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
          label="Kategori"
          options={CATEGORIES.map((c) => ({ value: c, label: c }))}
          value={formData.category}
          onChange={(e) => setFormData({ ...formData, category: e.target.value })}
        />

        <Input
          label="Nominal"
          type="number"
          min={0}
          value={formData.amount}
          onChange={(e) => setFormData({ ...formData, amount: Number(e.target.value) })}
          required
        />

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
