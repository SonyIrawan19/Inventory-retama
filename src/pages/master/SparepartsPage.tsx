import { useState, useMemo, useEffect } from 'react';
import {
  Plus,
  Edit2,
  Trash2,
  Package,
  MoreVertical,
} from 'lucide-react';
import {
  Card,
  CardHeader,
  CardTitle,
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
  Badge,
  Modal,
  Loading,
  EmptyState,
  Pagination,
  Alert,
} from '../../components/ui';
import {
  useSpareparts,
  useSuppliers,
  useCategories,
  useRacks,
  useTruckTypes,
  useSparepartTypes,
  useCreateSparepart,
  useUpdateSparepart,
  useDeleteSparepart,
  useDebounce,
} from '../../hooks';
import { formatCurrency, canEdit, canDelete, canCreate } from '../../lib/utils';
import { useToast } from '../../stores/toastStore';
import { useAuthStore } from '../../stores/authStore';
import { supabase } from '../../lib/supabase';
import type { Sparepart } from '../../types/database';

export function SparepartsPage() {
  const user = useAuthStore((s) => s.user);
  const role = user?.role;
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 300);
  const [filterCategory, setFilterCategory] = useState('');
  const [filterSupplier, setFilterSupplier] = useState('');
  const [filterTruckType, setFilterTruckType] = useState('');
  const [filterSparepartType, setFilterSparepartType] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingSparepart, setEditingSparepart] = useState<Sparepart | null>(null);

  const itemsPerPage = 10;

  const { data: spareparts, isLoading } = useSpareparts({
    category: filterCategory,
    supplier: filterSupplier,
    truckType: filterTruckType,
    sparepartType: filterSparepartType,
  });
  const { data: suppliers } = useSuppliers();
  const { data: categories } = useCategories();
  const { data: racks } = useRacks();
  const { data: truckTypes } = useTruckTypes();
  const { data: sparepartTypes } = useSparepartTypes();

  const createMutation = useCreateSparepart();
  const updateMutation = useUpdateSparepart();
  const deleteMutation = useDeleteSparepart();
  const toast = useToast();

  // Client-side search across multiple fields: name, code, brand, supplier, sparepart type
  const filteredSpareparts = useMemo(() => {
    if (!spareparts) return [];
    if (!debouncedSearch.trim()) return spareparts;
    const q = debouncedSearch.toLowerCase().trim();
    return spareparts.filter((s) =>
      s.name?.toLowerCase().includes(q) ||
      s.code?.toLowerCase().includes(q) ||
      s.brand?.toLowerCase().includes(q) ||
      s.supplier?.name?.toLowerCase().includes(q) ||
      s.sparepart_type?.name?.toLowerCase().includes(q) ||
      s.category?.name?.toLowerCase().includes(q)
    );
  }, [spareparts, debouncedSearch]);

  const totalPages = Math.ceil(filteredSpareparts.length / itemsPerPage);
  const paginatedData = filteredSpareparts.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleEdit = (sparepart: Sparepart) => {
    setEditingSparepart(sparepart);
    setShowModal(true);
  };

  const [deleteTarget, setDeleteTarget] = useState<Sparepart | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteRelations, setDeleteRelations] = useState<string[]>([]);

  const checkSparepartRelations = async (id: string): Promise<string[]> => {
    const relations: string[] = [];
    const checks = [
      { table: 'stock_in', label: 'Barang Masuk' },
      { table: 'stock_out', label: 'Barang Keluar' },
      { table: 'stock_opname', label: 'Stok Opname' },
    ];
    for (const check of checks) {
      try {
        const { count } = await supabase
          .from(check.table)
          .select('*', { count: 'exact', head: true })
          .eq('sparepart_id', id);
        if (count && count > 0) {
          relations.push(`${check.label} (${count} transaksi)`);
        }
      } catch {
        // table may not have sparepart_id column or RLS blocks — skip
      }
    }
    return relations;
  };

  const handleDelete = async (sparepart: Sparepart) => {
    setDeleteError(null);
    setDeleteRelations([]);
    try {
      await deleteMutation.mutateAsync(sparepart.id);
      toast.success('Sparepart berhasil dihapus');
      setDeleteTarget(null);
    } catch (error: any) {
      const errMsg = error?.message || '';
      if (errMsg.includes('foreign key') || errMsg.includes('violates') || errMsg.includes('constraint')) {
        const relations = await checkSparepartRelations(sparepart.id);
        setDeleteRelations(relations);
        if (relations.length > 0) {
          setDeleteError(
            `Sparepart tidak dapat dihapus karena masih digunakan pada: ${relations.join(', ')}. Hapus atau batalkan seluruh transaksi yang menggunakan sparepart ini terlebih dahulu.`
          );
        } else {
          setDeleteError(
            'Sparepart tidak dapat dihapus karena masih memiliki relasi dengan data transaksi. Hapus atau batalkan seluruh transaksi yang menggunakan sparepart ini terlebih dahulu.'
          );
        }
      } else {
        setDeleteError(errMsg || 'Gagal menghapus sparepart. Silakan coba lagi.');
      }
    }
  };

  const handleSave = async (data: Partial<Sparepart>) => {
    if (editingSparepart) {
      await updateMutation.mutateAsync({ id: editingSparepart.id, ...data });
    } else {
      await createMutation.mutateAsync(data);
    }
    setShowModal(false);
    setEditingSparepart(null);
  };

  if (isLoading) {
    return <Loading text="Memuat data sparepart..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            Data Sparepart
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            Kelola data sparepart truk
          </p>
        </div>
        {canCreate(role, 'master') && (
          <Button onClick={() => setShowModal(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Tambah Sparepart
          </Button>
        )}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 min-w-[200px]">
              <Input
                placeholder="Cari nama, kode, merk, supplier..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>
            <Select
              options={[{ value: '', label: 'Semua Kategori' }, ...(categories?.map((c) => ({ value: c.id, label: c.name })) || [])]}
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
            />
            <Select
              options={[{ value: '', label: 'Semua Supplier' }, ...(suppliers?.map((s) => ({ value: s.id, label: s.name })) || [])]}
              value={filterSupplier}
              onChange={(e) => setFilterSupplier(e.target.value)}
            />
            <Select
              options={[{ value: '', label: 'Semua Jenis Truck' }, ...(truckTypes?.map((t) => ({ value: t.id, label: t.name })) || [])]}
              value={filterTruckType}
              onChange={(e) => setFilterTruckType(e.target.value)}
            />
            <Select
              options={[{ value: '', label: 'Semua Jenis Sparepart' }, ...(sparepartTypes?.map((t) => ({ value: t.id, label: t.name })) || [])]}
              value={filterSparepartType}
              onChange={(e) => setFilterSparepartType(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      {paginatedData && paginatedData.length > 0 ? (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Kode</TableHead>
                <TableHead>Nama</TableHead>
                <TableHead>Kategori</TableHead>
                <TableHead>Jenis Truck</TableHead>
                <TableHead>Jenis Sparepart</TableHead>
                <TableHead>Merk</TableHead>
                <TableHead align="right">Stok</TableHead>
                <TableHead align="right">Min. Stok</TableHead>
                <TableHead align="right">Harga Beli</TableHead>
                <TableHead align="right">Harga Jual</TableHead>
                <TableHead>Status</TableHead>
                <TableHead align="center">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedData.map((sparepart) => (
                <TableRow key={sparepart.id}>
                  <TableCell>
                    <span className="font-mono text-sm">{sparepart.code}</span>
                  </TableCell>
                  <TableCell>
                    <div>
                      <p className="font-medium">{sparepart.name}</p>
                      {sparepart.supplier && (
                        <p className="text-xs text-gray-500">{sparepart.supplier.name}</p>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="info">{sparepart.category?.name || '-'}</Badge>
                  </TableCell>
                  <TableCell>{sparepart.truck_type?.name || '-'}</TableCell>
                  <TableCell>{sparepart.sparepart_type?.name || '-'}</TableCell>
                  <TableCell>{sparepart.brand || '-'}</TableCell>
                  <TableCell align="right">
                    <span
                      className={
                        sparepart.current_stock < sparepart.min_stock
                          ? 'text-red-600 font-semibold'
                          : ''
                      }
                    >
                      {sparepart.current_stock} {sparepart.unit}
                    </span>
                  </TableCell>
                  <TableCell align="right">
                    {sparepart.min_stock} {sparepart.unit}
                  </TableCell>
                  <TableCell align="right">
                    {formatCurrency(sparepart.buy_price)}
                  </TableCell>
                  <TableCell align="right">
                    {formatCurrency(sparepart.sell_price)}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        sparepart.current_stock < sparepart.min_stock
                          ? 'danger'
                          : sparepart.current_stock < sparepart.min_stock * 2
                          ? 'warning'
                          : 'success'
                      }
                    >
                      {sparepart.current_stock < sparepart.min_stock
                        ? 'Menipis'
                        : sparepart.status}
                    </Badge>
                  </TableCell>
                  <TableCell align="center">
                    <div className="flex items-center justify-center gap-2">
                      {canEdit(role, 'master') && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(sparepart)}
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                      )}
                      {canDelete(role, 'master') && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setDeleteTarget(sparepart);
                            setDeleteError(null);
                            setDeleteRelations([]);
                          }}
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
          icon={<Package className="w-8 h-8" />}
          title="Tidak ada data sparepart"
          description="Tambahkan sparepart baru untuk memulai"
          action={
            canCreate(role, 'master') ? (
              <Button onClick={() => setShowModal(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Tambah Sparepart
              </Button>
            ) : undefined
          }
        />
      )}

      {/* Add/Edit Modal */}
      <SparepartFormModal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          setEditingSparepart(null);
        }}
        sparepart={editingSparepart}
        onSave={handleSave}
        categories={categories || []}
        suppliers={suppliers || []}
        racks={racks || []}
        truckTypes={truckTypes || []}
        sparepartTypes={sparepartTypes || []}
        isLoading={createMutation.isPending || updateMutation.isPending}
      />

      {/* Delete Confirmation */}
      <Modal
        isOpen={!!deleteTarget}
        onClose={() => {
          setDeleteTarget(null);
          setDeleteError(null);
          setDeleteRelations([]);
        }}
        title="Hapus Sparepart"
        size="sm"
      >
        <div className="space-y-4">
          {deleteError ? (
            <>
              <Alert variant="error">
                {deleteError}
              </Alert>
              {deleteRelations.length > 0 && (
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Rincian relasi:</p>
                  <ul className="space-y-1">
                    {deleteRelations.map((rel) => (
                      <li key={rel} className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-red-400 shrink-0" />
                        {rel}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="flex justify-end">
                <Button variant="outline" onClick={() => {
                  setDeleteTarget(null);
                  setDeleteError(null);
                  setDeleteRelations([]);
                }}>
                  Tutup
                </Button>
              </div>
            </>
          ) : (
            <>
              <Alert variant="warning">
                Data sparepart <span className="font-semibold">{deleteTarget?.name}</span> yang dihapus tidak dapat dikembalikan.
              </Alert>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setDeleteTarget(null)}>
                  Batal
                </Button>
                <Button
                  variant="danger"
                  onClick={() => deleteTarget && handleDelete(deleteTarget)}
                  isLoading={deleteMutation.isPending}
                >
                  Hapus
                </Button>
              </div>
            </>
          )}
        </div>
      </Modal>
    </div>
  );
}

interface SparepartFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  sparepart: Sparepart | null;
  onSave: (data: Partial<Sparepart>) => void;
  categories: { id: string; name: string }[];
  suppliers: { id: string; name: string }[];
  racks: { id: string; code: string; name: string }[];
  truckTypes: { id: string; name: string }[];
  sparepartTypes: { id: string; name: string }[];
  isLoading?: boolean;
}

function SparepartFormModal({
  isOpen,
  onClose,
  sparepart,
  onSave,
  categories,
  suppliers,
  racks,
  truckTypes,
  sparepartTypes,
  isLoading,
}: SparepartFormModalProps) {
  const [formData, setFormData] = useState({
    code: sparepart?.code || '',
    name: sparepart?.name || '',
    category_id: sparepart?.category_id || '',
    brand: sparepart?.brand || '',
    supplier_id: sparepart?.supplier_id || '',
    truck_type_id: sparepart?.truck_type_id || '',
    sparepart_type_id: sparepart?.sparepart_type_id || '',
    buy_price: sparepart?.buy_price || 0,
    sell_price: sparepart?.sell_price || 0,
    rack_id: sparepart?.rack_id || '',
    unit: sparepart?.unit || 'pcs',
    min_stock: sparepart?.min_stock || 5,
    current_stock: sparepart?.current_stock || 0,
    status: sparepart?.status || 'active',
  });
  
  useEffect(() => {
    setFormData({
      code: sparepart?.code || '',
      name: sparepart?.name || '',
      category_id: sparepart?.category_id || '',
      brand: sparepart?.brand || '',
      supplier_id: sparepart?.supplier_id || '',
      truck_type_id: sparepart?.truck_type_id || '',
      sparepart_type_id: sparepart?.sparepart_type_id || '',
      buy_price: sparepart?.buy_price || 0,
      sell_price: sparepart?.sell_price || 0,
      rack_id: sparepart?.rack_id || '',
      unit: sparepart?.unit || 'pcs',
      min_stock: sparepart?.min_stock || 5,
      current_stock: sparepart?.current_stock || 0,
      status: sparepart?.status || 'active',
    });
  }, [sparepart, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...formData,
      buy_price: Number(formData.buy_price),
      sell_price: Number(formData.sell_price),
      min_stock: Number(formData.min_stock),
      current_stock: Number(formData.current_stock),
      category_id: formData.category_id || null,
      supplier_id: formData.supplier_id || null,
      rack_id: formData.rack_id || null,
      truck_type_id: formData.truck_type_id || null,
      sparepart_type_id: formData.sparepart_type_id || null,
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={sparepart ? 'Edit Sparepart' : 'Tambah Sparepart'} size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Kode Barang"
            value={formData.code}
            onChange={(e) => setFormData({ ...formData, code: e.target.value })}
            required
          />
          <Input
            label="Nama Barang"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Select
            label="Kategori"
            options={[
              { value: '', label: 'Pilih Kategori' },
              ...categories.map((c) => ({ value: c.id, label: c.name })),
            ]}
            value={formData.category_id}
            onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
          />
          <Input
            label="Merk"
            value={formData.brand}
            onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Select
            label="Supplier"
            options={[
              { value: '', label: 'Pilih Supplier' },
              ...suppliers.map((s) => ({ value: s.id, label: s.name })),
            ]}
            value={formData.supplier_id}
            onChange={(e) => setFormData({ ...formData, supplier_id: e.target.value })}
          />
          <Select
            label="Lokasi Rak"
            options={[
              { value: '', label: 'Pilih Rak' },
              ...racks.map((r) => ({ value: r.id, label: `${r.code} - ${r.name}` })),
            ]}
            value={formData.rack_id}
            onChange={(e) => setFormData({ ...formData, rack_id: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Select
            label="Jenis Truck"
            options={[
              { value: '', label: 'Pilih Jenis Truck' },
              ...truckTypes.map((t) => ({ value: t.id, label: t.name })),
            ]}
            value={formData.truck_type_id}
            onChange={(e) => setFormData({ ...formData, truck_type_id: e.target.value })}
          />
          <Select
            label="Jenis Sparepart"
            options={[
              { value: '', label: 'Pilih Jenis Sparepart' },
              ...sparepartTypes.map((t) => ({ value: t.id, label: t.name })),
            ]}
            value={formData.sparepart_type_id}
            onChange={(e) => setFormData({ ...formData, sparepart_type_id: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-3 gap-4">
          <Input
            label="Harga Beli"
            type="number"
            value={formData.buy_price}
            onChange={(e) => setFormData({ ...formData, buy_price: Number(e.target.value) })}
            required
          />
          <Input
            label="Harga Jual"
            type="number"
            value={formData.sell_price}
            onChange={(e) => setFormData({ ...formData, sell_price: Number(e.target.value) })}
            required
          />
          <Select
            label="Satuan"
            options={[
              { value: 'pcs', label: 'Pcs' },
              { value: 'set', label: 'Set' },
              { value: 'unit', label: 'Unit' },
              { value: 'liter', label: 'Liter' },
              { value: 'kg', label: 'Kg' },
            ]}
            value={formData.unit}
            onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Minimum Stok"
            type="number"
            value={formData.min_stock}
            onChange={(e) => setFormData({ ...formData, min_stock: Number(e.target.value) })}
            required
          />
          <Input
            label="Stok Saat Ini"
            type="number"
            value={formData.current_stock}
            onChange={(e) => setFormData({ ...formData, current_stock: Number(e.target.value) })}
            required
          />
        </div>

        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" isLoading={isLoading}>
            {sparepart ? 'Simpan Perubahan' : 'Tambah Sparepart'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
