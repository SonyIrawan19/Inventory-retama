import { useState, useMemo } from 'react';
import {
  Plus,
  Edit2,
  Trash2,
  Eye,
  Download,
  FileSpreadsheet,
  Disc,
  Droplet,
  Filter as FilterIcon,
} from 'lucide-react';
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
  Badge,
  Modal,
  Loading,
  EmptyState,
  Pagination,
  Alert,
  SearchableSelect,
} from '../../components/ui';
import {
  useSpareparts,
  useSuppliers,
  useCategories,
  useRacks,
  useSparepartTypes,
  useCreateSparepart,
  useUpdateSparepart,
  useDeleteSparepart,
  useDebounce,
} from '../../hooks';
import { formatCurrency, formatDate, canEdit, canDelete, canCreate } from '../../lib/utils';
import { useAuthStore } from '../../stores/authStore';
import { exportToCSV, exportToExcel } from '../../lib/exportUtils';
import { useToast } from '../../stores/toastStore';
import { supabase } from '../../lib/supabase';
import type { Sparepart } from '../../types/database';

export type SparepartCategoryKind = 'ban' | 'oli' | 'filter';

interface CategoryConfig {
  kind: SparepartCategoryKind;
  title: string;
  description: string;
  icon: React.ReactNode;
  /** sparepart_type IDs to include */
  typeIds: string[];
}

function useCategoryConfig(kind: SparepartCategoryKind): CategoryConfig {
  const { data: sparepartTypes } = useSparepartTypes();

return useMemo(() => {
  const types = sparepartTypes || [];

const findIds = (keyword: string) => {
  const key = keyword.toLowerCase();

  return types
    .filter((t) => {
      const name = t.name.toLowerCase();

      switch (key) {
        case 'ban':
          return name === 'ban' || name.startsWith('ban ');

        case 'oli':
          return name === 'oli' || name.startsWith('oli ');

        case 'filter':
          return name === 'filter' || name.startsWith('filter ');

        default:
          return false;
      }
    })
    .map((t) => t.id);
};

const banIds = findIds('ban');
const oliIds = findIds('oli');
const filterIds = findIds('filter');

  const configs: Record<SparepartCategoryKind, CategoryConfig> = {
    ban: {
      kind: 'ban',
      title: 'Data Ban',
      description: 'Kelola data ban kendaraan',
      icon: <Disc className="w-6 h-6" />,
      typeIds: banIds,
    },
    oli: {
      kind: 'oli',
      title: 'Data Oli',
      description: 'Kelola data oli kendaraan',
      icon: <Droplet className="w-6 h-6" />,
      typeIds: oliIds,
    },
    filter: {
      kind: 'filter',
      title: 'Data Filter',
      description: 'Kelola data filter kendaraan',
      icon: <FilterIcon className="w-6 h-6" />,
      typeIds: filterIds,
    },
  };

  return configs[kind];
}, [kind, sparepartTypes]);
}

const ITEMS_PER_PAGE = 10;

export function SparepartCategoryPage({ kind }: { kind: SparepartCategoryKind }) {
  const config = useCategoryConfig(kind);
  const user = useAuthStore((s) => s.user);
  const role = user?.role;
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 300);
  const [filterSupplier, setFilterSupplier] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showFormModal, setShowFormModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [editing, setEditing] = useState<Sparepart | null>(null);
  const [detailTarget, setDetailTarget] = useState<Sparepart | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Sparepart | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteRelations, setDeleteRelations] = useState<string[]>([]);

  const hookFilters: any = {};
  if (config.typeIds.length > 0) {
    hookFilters.sparepartTypeIds = config.typeIds;
  }
  if (filterSupplier) hookFilters.supplier = filterSupplier;
  if (filterCategory) hookFilters.category = filterCategory;

  const { data: spareparts, isLoading } = useSpareparts(hookFilters);
  const { data: suppliers } = useSuppliers();
  const { data: categories } = useCategories();
  const { data: racks } = useRacks();
  const { data: sparepartTypes } = useSparepartTypes();

  const createMutation = useCreateSparepart();
  const updateMutation = useUpdateSparepart();
  const deleteMutation = useDeleteSparepart();
  const toast = useToast();

const filteredData = useMemo(() => {
  if (!spareparts) return [];

  // Khusus Data Ban:
  // ban dengan stok 0 / habis tidak ditampilkan
  const availableData = spareparts.filter((s) => {
    if (kind === 'ban') {
      return Number(s.current_stock || 0) > 0;
    }

    return true;
  });

  // Kalau search kosong, tampilkan semua data yang tersedia
  if (!debouncedSearch.trim()) {
    return availableData;
  }

  const q = debouncedSearch.toLowerCase().trim();

  return availableData.filter(
    (s) =>
      s.name?.toLowerCase().includes(q) ||
      s.code?.toLowerCase().includes(q) ||
      s.brand?.toLowerCase().includes(q) ||
      s.supplier?.name?.toLowerCase().includes(q) ||
      s.rack?.name?.toLowerCase().includes(q) ||
      s.sparepart_type?.name?.toLowerCase().includes(q) ||
      s.category?.name?.toLowerCase().includes(q)
  );
}, [spareparts, debouncedSearch, kind]);

// Pagination
const totalPages = Math.ceil(
  filteredData.length / ITEMS_PER_PAGE
);

const paginatedData = filteredData.slice(
  (currentPage - 1) * ITEMS_PER_PAGE,
  currentPage * ITEMS_PER_PAGE
);

// Total stok
const totalStock = useMemo(() => {
  return filteredData.reduce(
    (total, item) => total + Number(item.current_stock || 0),
    0
  );
}, [filteredData]);

// Jumlah barang dengan stok menipis
const lowStockCount = useMemo(() => {
  return filteredData.filter(
    (item) =>
      Number(item.current_stock || 0) <
      Number(item.min_stock || 0)
  ).length;
}, [filteredData]);

// Ringkasan stok khusus Data Ban
const tireStockSummary = useMemo(() => {
  if (kind !== 'ban') return [];

  const grouped = filteredData.reduce(
    (acc, item) => {
      const name = item.name?.trim() || 'Tanpa Nama';
      const stock = Number(item.current_stock || 0);

      if (!acc[name]) {
        acc[name] = {
          name,
          totalStock: 0,
        };
      }

      acc[name].totalStock += stock;

      return acc;
    },
    {} as Record<
      string,
      {
        name: string;
        totalStock: number;
      }
    >
  );

  return Object.values(grouped)
    .filter((item) => item.totalStock > 0)
    .sort((a, b) => a.name.localeCompare(b.name));
}, [filteredData, kind]);

  const handleSave = async (data: Partial<Sparepart>) => {
    try {
      if (editing) {
        await updateMutation.mutateAsync({ id: editing.id, ...data });
        toast.success('Data berhasil diperbarui');
      } else {
        await createMutation.mutateAsync(data);
        toast.success('Data berhasil ditambahkan');
      }
      setShowFormModal(false);
      setEditing(null);
    } catch (error: any) {
      toast.error(error.message || 'Gagal menyimpan data');
    }
  };

  const checkRelations = async (id: string): Promise<string[]> => {
    const relations: string[] = [];
    const checks = [
      { table: 'stock_in', label: 'Barang Masuk' },
      { table: 'stock_out', label: 'Barang Keluar' },
      { table: 'maintenance_items', label: 'Maintenance' },
      { table: 'sparepart_usage_history', label: 'Riwayat Pemakaian' },
      { table: 'sparepart_replacement_history', label: 'Riwayat Penggantian' },
    ];
    for (const check of checks) {
      try {
        const { count } = await supabase.from(check.table).select('*', { count: 'exact', head: true }).eq('sparepart_id', id);
        if (count && count > 0) relations.push(`${check.label} (${count})`);
      } catch { /* skip */ }
    }
    return relations;
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleteError(null);
    setDeleteRelations([]);
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      toast.success('Data berhasil dihapus');
      setDeleteTarget(null);
    } catch (error: any) {
      const msg = error?.message || '';
      if (msg.includes('foreign key') || msg.includes('violates') || msg.includes('constraint')) {
        const rels = await checkRelations(deleteTarget.id);
        setDeleteRelations(rels);
        setDeleteError(
          rels.length > 0
            ? `Data tidak dapat dihapus karena masih memiliki riwayat transaksi: ${rels.join(', ')}.`
            : 'Data tidak dapat dihapus karena masih memiliki relasi dengan data transaksi lainnya.'
        );
      } else {
        setDeleteError(msg || 'Gagal menghapus data. Silakan coba lagi.');
      }
    }
  };

  const handleExport = (format: 'csv' | 'excel') => {
    if (!filteredData.length) return;
    const baseHeaders = ['Kode', 'Nama', 'Merk', 'Supplier', 'Rak Gudang', 'Harga Beli', 'Harga Jual', 'Min. Stok', 'Stok Saat Ini', 'Satuan', 'Status'];
    const dynamicHeaders: string[] = [];
    if (kind === 'ban') dynamicHeaders.push('Ukuran Ban', 'Jenis Ban', 'DOT', 'Masa Pakai (Bln)', 'Masa Pakai (KM)');
    if (kind === 'oli') dynamicHeaders.push('SAE/Viskositas', 'Volume');
    if (kind === 'filter') dynamicHeaders.push('Nomor Part');
    const headers = [...baseHeaders.slice(0, 3), ...dynamicHeaders, ...baseHeaders.slice(3)];

    const rows = filteredData.map((s) => {
      const base = [
        s.code, s.name, s.brand || '-',
        ...(kind === 'ban' ? [s.ban_size || '-', s.ban_type || '-', s.dot_code || '-', s.lifespan_months ? `${s.lifespan_months} bln` : '-', s.lifespan_km ? `${s.lifespan_km.toLocaleString('id-ID')} KM` : '-'] : []),
        ...(kind === 'oli' ? [s.oli_sae || '-', s.oli_volume || '-'] : []),
        ...(kind === 'filter' ? [s.filter_part_number || '-'] : []),
        s.supplier?.name || '-', s.rack ? `${s.rack.code} - ${s.rack.name}` : '-',
        formatCurrency(s.buy_price), formatCurrency(s.sell_price),
        s.min_stock, s.current_stock, s.unit, s.status,
      ];
      return base;
    });

    if (format === 'csv') exportToCSV(`data-${kind}`, headers, rows);
    else exportToExcel(`data-${kind}`, headers, rows);
  };

  if (isLoading) return <Loading text={`Memuat ${config.title}...`} />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-blue-600 dark:text-blue-400">
            {config.icon}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{config.title}</h1>
            <p className="text-gray-500 dark:text-gray-400">{config.description}</p>
          </div>
        </div>
        {canCreate(role, 'master') && (
          <Button onClick={() => { setEditing(null); setShowFormModal(true); }}>
            <Plus className="w-4 h-4 mr-2" /> Tambah Data
          </Button>
        )}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="flex-1 min-w-[200px]">
              <Input
                placeholder="Cari kode, nama, merk, supplier, rak..."
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
              />
            </div>
            <Select
              options={[{ value: '', label: 'Semua Supplier' }, ...(suppliers?.map((s) => ({ value: s.id, label: s.name })) || [])]}
              value={filterSupplier}
              onChange={(e) => setFilterSupplier(e.target.value)}
            />
            <Select
              options={[{ value: '', label: 'Semua Kategori' }, ...(categories?.map((c) => ({ value: c.id, label: c.name })) || [])]}
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
            />
          </div>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mt-3">
  {/* Tombol Export */}
  <div className="flex gap-2">
    <Button
      variant="outline"
      size="sm"
      onClick={() => handleExport('excel')}
    >
      <FileSpreadsheet className="w-4 h-4 mr-1" />
      Export Excel
    </Button>

    <Button
      variant="outline"
      size="sm"
      onClick={() => handleExport('csv')}
    >
      <Download className="w-4 h-4 mr-1" />
      Export CSV
    </Button>
  </div>

  {/* Informasi Stok */}
  <div className="flex items-center gap-3">
    <div className="px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700">
      <span className="text-sm text-gray-500 dark:text-gray-400">
        Total Stok:
      </span>

      <span className="ml-2 font-bold text-gray-900 dark:text-gray-100">
        {totalStock}
      </span>
    </div>

    {lowStockCount > 0 && (
      <div className="px-4 py-2 rounded-lg border border-red-200 dark:border-red-900">
        <span className="text-sm text-red-600 dark:text-red-400">
          Stok Menipis:
        </span>

        <span className="ml-2 font-bold text-red-600 dark:text-red-400">
          {lowStockCount}
        </span>
      </div>
    )}
  </div>
</div>
        </CardContent>
      </Card>
{/* Ringkasan Stok Ban */}
{kind === 'ban' && tireStockSummary.length > 0 && (
  <Card>
    <CardContent className="p-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            Ringkasan Stok Ban
          </h3>

          <p className="text-sm text-gray-500 dark:text-gray-400">
            Total stok berdasarkan nama ban
          </p>
        </div>

        <Badge variant="info">
          {tireStockSummary.length} Jenis Ban
        </Badge>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {tireStockSummary.map((item) => (
          <div
            key={item.name}
            className="p-4 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800"
          >
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {item.name}
            </p>

            <div className="flex items-end gap-1 mt-1">
              <span className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                {item.totalStock}
              </span>

              <span className="text-sm text-gray-500 dark:text-gray-400 mb-1">
                pcs
              </span>
            </div>
          </div>
        ))}
      </div>
    </CardContent>
  </Card>
)}
      {/* Table */}
      {paginatedData.length > 0 ? (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Kode</TableHead>
                <TableHead>Nama</TableHead>
                <TableHead>Merk</TableHead>
                {kind === 'ban' && <TableHead>Ukuran</TableHead>}
                {kind === 'ban' && <TableHead>Jenis Ban</TableHead>}
                {kind === 'ban' && <TableHead>DOT</TableHead>}
                {kind === 'ban' && <TableHead>Masa Pakai (Bln)</TableHead>}
                {kind === 'ban' && <TableHead>Masa Pakai (KM)</TableHead>}
                {kind === 'oli' && <TableHead>SAE/Viskositas</TableHead>}
                {kind === 'oli' && <TableHead>Volume</TableHead>}
                {kind === 'filter' && <TableHead>Nomor Part</TableHead>}
                <TableHead>Supplier</TableHead>
                <TableHead>Rak</TableHead>
                <TableHead align="right">Harga Beli</TableHead>
                <TableHead align="right">Harga Jual</TableHead>
                <TableHead align="right">Min. Stok</TableHead>
                <TableHead align="right">Stok</TableHead>
                <TableHead>Status</TableHead>
                <TableHead align="center">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedData.map((s) => (
                <TableRow key={s.id}>
                  <TableCell><span className="font-mono text-sm">{s.code}</span></TableCell>
                  <TableCell><span className="font-medium">{s.name}</span></TableCell>
                  <TableCell>{s.brand || '-'}</TableCell>
                  {kind === 'ban' && <TableCell>{s.ban_size || '-'}</TableCell>}
                  {kind === 'ban' && <TableCell>{s.ban_type || '-'}</TableCell>}
                  {kind === 'ban' && <TableCell>{s.dot_code || '-'}</TableCell>}
                  {kind === 'ban' && <TableCell>{s.lifespan_months ? `${s.lifespan_months} bln` : '-'}</TableCell>}
                  {kind === 'ban' && <TableCell>{s.lifespan_km ? `${s.lifespan_km.toLocaleString('id-ID')}` : '-'}</TableCell>}
                  {kind === 'oli' && <TableCell>{s.oli_sae || '-'}</TableCell>}
                  {kind === 'oli' && <TableCell>{s.oli_volume || '-'}</TableCell>}
                  {kind === 'filter' && <TableCell><span className="font-mono text-sm">{s.filter_part_number || '-'}</span></TableCell>}
                  <TableCell>{s.supplier?.name || '-'}</TableCell>
                  <TableCell>{s.rack ? `${s.rack.code} - ${s.rack.name}` : '-'}</TableCell>
                  <TableCell align="right">{formatCurrency(s.buy_price)}</TableCell>
                  <TableCell align="right">{formatCurrency(s.sell_price)}</TableCell>
                  <TableCell align="right">{s.min_stock} {s.unit}</TableCell>
                  <TableCell align="right">
                    <span className={s.current_stock < s.min_stock ? 'text-red-600 font-semibold' : ''}>
                      {s.current_stock} {s.unit}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge variant={s.current_stock < s.min_stock ? 'danger' : s.current_stock < s.min_stock * 2 ? 'warning' : 'success'}>
                      {s.current_stock < s.min_stock ? 'Menipis' : s.status}
                    </Badge>
                  </TableCell>
                  <TableCell align="center">
                    <div className="flex items-center justify-center gap-1">
                      <Button variant="ghost" size="sm" onClick={() => { setDetailTarget(s); setShowDetailModal(true); }} title="Lihat Detail">
                        <Eye className="w-4 h-4" />
                      </Button>
                      {canEdit(role, 'master') && (
                        <Button variant="ghost" size="sm" onClick={() => { setEditing(s); setShowFormModal(true); }} title="Edit">
                          <Edit2 className="w-4 h-4" />
                        </Button>
                      )}
                      {canDelete(role, 'master') && (
                        <Button variant="ghost" size="sm" onClick={() => { setDeleteTarget(s); setDeleteError(null); setDeleteRelations([]); }} title="Hapus">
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
              <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
            </div>
          )}
        </Card>
      ) : (
        <EmptyState
          icon={config.icon}
          title={`Tidak ada data ${config.title.toLowerCase()}`}
          description="Tambahkan data baru untuk memulai"
          action={canCreate(role, 'master') ? <Button onClick={() => { setEditing(null); setShowFormModal(true); }}><Plus className="w-4 h-4 mr-2" /> Tambah Data</Button> : undefined}
        />
      )}

      {/* Form Modal */}
      {showFormModal && (
        <SparepartCategoryFormModal
          isOpen={showFormModal}
          onClose={() => { setShowFormModal(false); setEditing(null); }}
          sparepart={editing}
          kind={kind}
          categories={categories || []}
          suppliers={suppliers || []}
          racks={racks || []}
          sparepartTypes={sparepartTypes || []}
          onSave={handleSave}
          isLoading={createMutation.isPending || updateMutation.isPending}
        />
      )}

      {/* Detail Modal */}
      <Modal isOpen={showDetailModal} onClose={() => { setShowDetailModal(false); setDetailTarget(null); }} title="Detail Sparepart" size="lg">
        {detailTarget && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div><p className="text-sm text-gray-500">Kode</p><p className="font-mono font-medium">{detailTarget.code}</p></div>
              <div><p className="text-sm text-gray-500">Nama</p><p className="font-medium">{detailTarget.name}</p></div>
              <div><p className="text-sm text-gray-500">Merk</p><p className="font-medium">{detailTarget.brand || '-'}</p></div>
              <div><p className="text-sm text-gray-500">Kategori</p><p className="font-medium">{detailTarget.category?.name || '-'}</p></div>
              <div><p className="text-sm text-gray-500">Jenis Sparepart</p><p className="font-medium">{detailTarget.sparepart_type?.name || '-'}</p></div>
              <div><p className="text-sm text-gray-500">Supplier</p><p className="font-medium">{detailTarget.supplier?.name || '-'}</p></div>
              <div><p className="text-sm text-gray-500">Rak Gudang</p><p className="font-medium">{detailTarget.rack ? `${detailTarget.rack.code} - ${detailTarget.rack.name}` : '-'}</p></div>
              <div><p className="text-sm text-gray-500">Satuan</p><p className="font-medium">{detailTarget.unit}</p></div>
              <div><p className="text-sm text-gray-500">Harga Beli</p><p className="font-medium">{formatCurrency(detailTarget.buy_price)}</p></div>
              <div><p className="text-sm text-gray-500">Harga Jual</p><p className="font-medium">{formatCurrency(detailTarget.sell_price)}</p></div>
              <div><p className="text-sm text-gray-500">Min. Stok</p><p className="font-medium">{detailTarget.min_stock} {detailTarget.unit}</p></div>
              <div><p className="text-sm text-gray-500">Stok Saat Ini</p><p className="font-medium">{detailTarget.current_stock} {detailTarget.unit}</p></div>
              {kind === 'ban' && <div><p className="text-sm text-gray-500">Ukuran Ban</p><p className="font-medium">{detailTarget.ban_size || '-'}</p></div>}
              {kind === 'ban' && <div><p className="text-sm text-gray-500">Jenis Ban</p><p className="font-medium">{detailTarget.ban_type || '-'}</p></div>}
              {kind === 'ban' && <div><p className="text-sm text-gray-500">DOT Code</p><p className="font-medium">{detailTarget.dot_code || '-'}</p></div>}
              {kind === 'ban' && <div><p className="text-sm text-gray-500">Masa Pakai (Bulan)</p><p className="font-medium">{detailTarget.lifespan_months ? `${detailTarget.lifespan_months} bulan` : '-'}</p></div>}
              {kind === 'ban' && <div><p className="text-sm text-gray-500">Masa Pakai (KM)</p><p className="font-medium">{detailTarget.lifespan_km ? `${detailTarget.lifespan_km.toLocaleString('id-ID')} KM` : '-'}</p></div>}
              {kind === 'oli' && <div><p className="text-sm text-gray-500">SAE/Viskositas</p><p className="font-medium">{detailTarget.oli_sae || '-'}</p></div>}
              {kind === 'oli' && <div><p className="text-sm text-gray-500">Volume</p><p className="font-medium">{detailTarget.oli_volume || '-'}</p></div>}
              {kind === 'filter' && <div><p className="text-sm text-gray-500">Nomor Part</p><p className="font-medium">{detailTarget.filter_part_number || '-'}</p></div>}
              <div><p className="text-sm text-gray-500">Status</p><Badge variant={detailTarget.current_stock < detailTarget.min_stock ? 'danger' : 'success'}>{detailTarget.current_stock < detailTarget.min_stock ? 'Menipis' : detailTarget.status}</Badge></div>
              <div><p className="text-sm text-gray-500">Dibuat</p><p className="font-medium">{formatDate(detailTarget.created_at)}</p></div>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Modal */}
      <Modal isOpen={!!deleteTarget} onClose={() => { setDeleteTarget(null); setDeleteError(null); setDeleteRelations([]); }} title="Hapus Data" size="sm">
        <div className="space-y-4">
          {deleteError ? (
            <>
              <Alert variant="error">{deleteError}</Alert>
              {deleteRelations.length > 0 && (
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Rincian relasi:</p>
                  <ul className="space-y-1">
                    {deleteRelations.map((rel) => (
                      <li key={rel} className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-red-400 shrink-0" />{rel}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="flex justify-end">
                <Button variant="outline" onClick={() => { setDeleteTarget(null); setDeleteError(null); setDeleteRelations([]); }}>Tutup</Button>
              </div>
            </>
          ) : (
            <>
              <Alert variant="warning">
                Apakah Anda yakin ingin menghapus data <span className="font-semibold">{deleteTarget?.name}</span>? Tindakan ini tidak dapat dibatalkan.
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

// ============================================================
// Form Modal with Dynamic Fields
// ============================================================
interface FormModalProps {
  isOpen: boolean;
  onClose: () => void;
  sparepart: Sparepart | null;
  kind: SparepartCategoryKind;
  categories: { id: string; name: string }[];
  suppliers: { id: string; name: string }[];
  racks: { id: string; code: string; name: string }[];
  sparepartTypes: { id: string; name: string }[];
  onSave: (data: Partial<Sparepart>) => void;
  isLoading?: boolean;
}

function SparepartCategoryFormModal({
  isOpen, onClose, sparepart, kind, categories, suppliers, racks, sparepartTypes, onSave, isLoading,
}: FormModalProps) 
{
const defaultSparepartTypeId = useMemo(() => {
 if (kind === 'ban') {
  return (
    sparepartTypes.find((t) => {
      const name = t.name.toLowerCase();
      return name === 'ban' || name.startsWith('ban ');
    })?.id || ''
  );
}

if (kind === 'oli') {
  return (
    sparepartTypes.find((t) => {
      const name = t.name.toLowerCase();
      return name.startsWith('oli ');
    })?.id || ''
  );
}

if (kind === 'filter') {
  return (
    sparepartTypes.find((t) => {
      const name = t.name.toLowerCase();
      return name === 'filter' || name.startsWith('filter ');
    })?.id || ''
  );
}

  return sparepart?.sparepart_type_id || '';
}, [kind, sparepartTypes, sparepart]);

  const [formData, setFormData] = useState({
    code: sparepart?.code || '',
    name: sparepart?.name || '',
    category_id: sparepart?.category_id || '',
    brand: sparepart?.brand || '',
    supplier_id: sparepart?.supplier_id || '',
    rack_id: sparepart?.rack_id || '',
    sparepart_type_id: sparepart?.sparepart_type_id || defaultSparepartTypeId,
    buy_price: sparepart?.buy_price ?? 0,
    sell_price: sparepart?.sell_price ?? 0,
    unit: sparepart?.unit || 'pcs',
    min_stock: sparepart?.min_stock ?? 5,
    current_stock: sparepart?.current_stock ?? 0,
    status: sparepart?.status || 'active',
    ban_size: sparepart?.ban_size || '',
    ban_type: sparepart?.ban_type || '',
    dot_code: sparepart?.dot_code || '',
    lifespan_months: sparepart?.lifespan_months ?? 0,
    lifespan_km: sparepart?.lifespan_km ?? 0,
    oli_sae: sparepart?.oli_sae || '',
    oli_volume: sparepart?.oli_volume || '',
    filter_part_number: sparepart?.filter_part_number || '',
  });
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!formData.code.trim()) { setError('Kode wajib diisi'); return; }
    if (!formData.name.trim()) { setError('Nama wajib diisi'); return; }
    if (formData.buy_price < 0 || formData.sell_price < 0) { setError('Harga tidak boleh negatif'); return; }

    onSave({
      ...formData,
      buy_price: Number(formData.buy_price),
      sell_price: Number(formData.sell_price),
      min_stock: Number(formData.min_stock),
      current_stock: Number(formData.current_stock),
      category_id: formData.category_id || null,
      supplier_id: formData.supplier_id || null,
      rack_id: formData.rack_id || null,
      sparepart_type_id: formData.sparepart_type_id || null,
      ban_size: formData.ban_size || null,
      ban_type: formData.ban_type || null,
      dot_code: formData.dot_code || null,
      lifespan_months: formData.lifespan_months ? Number(formData.lifespan_months) : null,
      lifespan_km: formData.lifespan_km ? Number(formData.lifespan_km) : null,
      oli_sae: formData.oli_sae || null,
      oli_volume: formData.oli_volume || null,
      filter_part_number: formData.filter_part_number || null,
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={sparepart ? 'Edit Data' : 'Tambah Data'} size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <Alert variant="error">{error}</Alert>}

        <div className="grid grid-cols-2 gap-4">
          <Input label="Kode *" value={formData.code} onChange={(e) => setFormData({ ...formData, code: e.target.value })} required />
          <Input label="Nama *" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input label="Merk" value={formData.brand} onChange={(e) => setFormData({ ...formData, brand: e.target.value })} />
          <Select
            label="Kategori"
            options={[{ value: '', label: 'Pilih Kategori' }, ...categories.map((c) => ({ value: c.id, label: c.name }))]}
            value={formData.category_id}
            onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <SearchableSelect
            label="Supplier"
            options={suppliers.map((s) => ({ value: s.id, label: s.name }))}
            value={formData.supplier_id}
            onChange={(v) => setFormData({ ...formData, supplier_id: v })}
            placeholder="Pilih Supplier"
            searchPlaceholder="Cari supplier..."
          />
          <SearchableSelect
            label="Rak Gudang"
            options={racks.map((r) => ({ value: r.id, label: `${r.code} - ${r.name}` }))}
            value={formData.rack_id}
            onChange={(v) => setFormData({ ...formData, rack_id: v })}
            placeholder="Pilih Rak"
            searchPlaceholder="Cari rak..."
          />
        </div>

        {/* Dynamic fields based on category */}
        {kind === 'ban' && (
          <>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Ukuran Ban" value={formData.ban_size} onChange={(e) => setFormData({ ...formData, ban_size: e.target.value })} placeholder="Contoh: 11R22.5" />
            <Select
              label="Jenis Ban"
              options={[{ value: '', label: 'Pilih Jenis' }, { value: 'Tubeless', label: 'Tubeless' }, { value: 'Tubetype', label: 'Tubetype' }, { value: 'Bias', label: 'Bias' }, { value: 'Radial', label: 'Radial' }]}
              value={formData.ban_type}
              onChange={(e) => setFormData({ ...formData, ban_type: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <Input label="DOT Code" value={formData.dot_code} onChange={(e) => setFormData({ ...formData, dot_code: e.target.value })} placeholder="Contoh: 2423" />
            <Input label="Masa Pakai (Bulan)" type="number" min={0} value={formData.lifespan_months} onChange={(e) => setFormData({ ...formData, lifespan_months: Number(e.target.value) })} placeholder="Contoh: 36" />
            <Input label="Masa Pakai (KM)" type="number" min={0} value={formData.lifespan_km} onChange={(e) => setFormData({ ...formData, lifespan_km: Number(e.target.value) })} placeholder="Contoh: 80000" />
          </div>
          </>
        )}
        <Input
          label="Volume"
          value={formData.oli_volume}
          onChange={(e) =>
            setFormData({
              ...formData,
              oli_volume: e.target.value.replace(',', '.'),
            })
          }
          placeholder="Contoh: 1,5 atau 20"
        />
        {kind === 'filter' && (
          <Input label="Nomor Part" value={formData.filter_part_number} onChange={(e) => setFormData({ ...formData, filter_part_number: e.target.value })} placeholder="Contoh: WIX 51348" />
        )}

        <div className="grid grid-cols-3 gap-4">
          <Input label="Harga Beli *" type="number" min={0} value={formData.buy_price} onChange={(e) => setFormData({ ...formData, buy_price: Number(e.target.value) })} required />
          <Input label="Harga Jual *" type="number" min={0} value={formData.sell_price} onChange={(e) => setFormData({ ...formData, sell_price: Number(e.target.value) })} required />
          <Select
            label="Satuan"
            options={[{ value: 'pcs', label: 'Pcs' }, { value: 'set', label: 'Set' }, { value: 'unit', label: 'Unit' }, { value: 'liter', label: 'Liter' }, { value: 'kg', label: 'Kg' }, { value: 'm', label: 'Meter' }, { value: 'box', label: 'Box' }]}
            value={formData.unit}
            onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input label="Min. Stok *" type="number" min={0} value={formData.min_stock} onChange={(e) => setFormData({ ...formData, min_stock: Number(e.target.value) })} required />
          <Input label="Stok Saat Ini *" type="number" min={0} value={formData.current_stock} onChange={(e) => setFormData({ ...formData, current_stock: Number(e.target.value) })} required />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Batal</Button>
          <Button type="submit" isLoading={isLoading}>{sparepart ? 'Simpan Perubahan' : 'Tambah Data'}</Button>
        </div>
      </form>
    </Modal>
  );
}
