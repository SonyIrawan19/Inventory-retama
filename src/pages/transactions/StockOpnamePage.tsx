import { useState } from 'react';
import { Plus, Search, ClipboardCheck, AlertTriangle } from 'lucide-react';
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
  Modal,
  Badge,
  Loading,
  EmptyState,
  Alert,
} from '../../components/ui';
import { useSpareparts, useAuth } from '../../hooks';
import { supabase } from '../../lib/supabase';
import { formatDate } from '../../lib/utils';
import type { Sparepart, StockOpname } from '../../types/database';

export function StockOpnamePage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [opnameHistory, setOpnameHistory] = useState<StockOpname[]>([]);
  const { user } = useAuth();

  const { data: spareparts, isLoading } = useSpareparts({ search: searchQuery });

  const filteredData = spareparts?.filter(
    (s) =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleStockOpname = async (data: {
    sparepart_id: string;
    physical_stock: number;
    notes: string;
  }) => {
    const sparepart = spareparts?.find((s) => s.id === data.sparepart_id);
    if (!sparepart || !user) return;

    const difference = data.physical_stock - sparepart.current_stock;
    const percentage = sparepart.current_stock > 0
      ? (Math.abs(difference) / sparepart.current_stock) * 100
      : 100;

    const { error } = await supabase.from('stock_opname').insert({
      date: new Date().toISOString().split('T')[0],
      sparepart_id: data.sparepart_id,
      system_stock: sparepart.current_stock,
      physical_stock: data.physical_stock,
      difference,
      difference_percentage: percentage,
      notes: data.notes,
      created_by: user.id,
    });

    if (!error) {
      // Update sparepart stock
      await supabase
        .from('spareparts')
        .update({ current_stock: data.physical_stock })
        .eq('id', data.sparepart_id);

      setShowModal(false);
    }
  };

  if (isLoading) {
    return <Loading text="Memuat data..." />;
  }

  const lowStockItems = spareparts?.filter((s) => s.current_stock < s.min_stock) || [];
  const zeroStockItems = spareparts?.filter((s) => s.current_stock === 0) || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            Stok Opname
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            Perbandingan stok sistem dan fisik
          </p>
        </div>
        <Button onClick={() => setShowModal(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Stok Opname
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20">
                <ClipboardCheck className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Total Sparepart
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {spareparts?.length || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-lg bg-yellow-50 dark:bg-yellow-900/20">
                <AlertTriangle className="w-6 h-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Stok Menipis
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {lowStockItems.length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/20">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Stok Habis
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {zeroStockItems.length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <Input
            placeholder="Cari kode atau nama sparepart..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </CardContent>
      </Card>

      {/* Table */}
      {filteredData && filteredData.length > 0 ? (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Kode</TableHead>
                <TableHead>Nama</TableHead>
                <TableHead>Kategori</TableHead>
                <TableHead align="right">Stok Sistem</TableHead>
                <TableHead align="right">Min. Stok</TableHead>
                <TableHead align="right">Nilai Stok</TableHead>
                <TableHead>Status</TableHead>
                <TableHead align="center">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredData.map((sparepart) => (
                <TableRow key={sparepart.id}>
                  <TableCell>
                    <span className="font-mono text-sm">{sparepart.code}</span>
                  </TableCell>
                  <TableCell>
                    <p className="font-medium">{sparepart.name}</p>
                  </TableCell>
                  <TableCell>
                    <Badge variant="info">{sparepart.category?.name || '-'}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-2">
                      <span
                        className={
                          sparepart.current_stock < sparepart.min_stock
                            ? 'text-red-600 font-semibold'
                            : ''
                        }
                      >
                        {sparepart.current_stock} {sparepart.unit}
                      </span>
                      {sparepart.current_stock === 0 && (
                        <Badge variant="danger">Habis</Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell align="right">
                    {sparepart.min_stock} {sparepart.unit}
                  </TableCell>
                  <TableCell align="right">
                    {new Intl.NumberFormat('id-ID', {
                      style: 'currency',
                      currency: 'IDR',
                    }).format(sparepart.current_stock * sparepart.buy_price)}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        sparepart.current_stock === 0
                          ? 'danger'
                          : sparepart.current_stock < sparepart.min_stock
                          ? 'warning'
                          : 'success'
                      }
                    >
                      {sparepart.current_stock === 0
                        ? 'Habis'
                        : sparepart.current_stock < sparepart.min_stock
                        ? 'Menipis'
                        : 'Normal'}
                    </Badge>
                  </TableCell>
                  <TableCell align="center">
                    <Button variant="outline" size="sm" onClick={() => setShowModal(true)}>
                      Opname
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      ) : (
        <Card>
          <EmptyState
            icon={<ClipboardCheck className="w-8 h-8" />}
            title="Tidak ada data sparepart"
          />
        </Card>
      )}

      {/* Stock Opname Modal */}
      <StockOpnameModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        spareparts={spareparts || []}
        onSave={handleStockOpname}
      />
    </div>
  );
}

interface StockOpnameModalProps {
  isOpen: boolean;
  onClose: () => void;
  spareparts: Sparepart[];
  onSave: (data: { sparepart_id: string; physical_stock: number; notes: string }) => void;
}

function StockOpnameModal({ isOpen, onClose, spareparts, onSave }: StockOpnameModalProps) {
  const [formData, setFormData] = useState({
    sparepart_id: '',
    physical_stock: 0,
    notes: '',
  });

  const selectedSparepart = spareparts.find((s) => s.id === formData.sparepart_id);
  const difference = selectedSparepart
    ? formData.physical_stock - selectedSparepart.current_stock
    : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...formData,
      physical_stock: Number(formData.physical_stock),
    });
    setFormData({ sparepart_id: '', physical_stock: 0, notes: '' });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Stok Opname" size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Select
          label="Sparepart"
          options={[
            { value: '', label: 'Pilih Sparepart' },
            ...spareparts.map((s) => ({
              value: s.id,
              label: `${s.code} - ${s.name}`,
            })),
          ]}
          value={formData.sparepart_id}
          onChange={(e) => setFormData({ ...formData, sparepart_id: e.target.value })}
          required
        />

        {selectedSparepart && (
          <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Stok Sistem:</span>
              <span className="font-medium">
                {selectedSparepart.current_stock} {selectedSparepart.unit}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Minimum Stok:</span>
              <span className="font-medium">
                {selectedSparepart.min_stock} {selectedSparepart.unit}
              </span>
            </div>
          </div>
        )}

        <Input
          label="Stok Fisik"
          type="number"
          min="0"
          value={formData.physical_stock}
          onChange={(e) => setFormData({ ...formData, physical_stock: Number(e.target.value) })}
          required
        />

        {selectedSparepart && (
          <div
            className={`p-4 rounded-lg ${
              difference === 0
                ? 'bg-green-50 dark:bg-green-900/20'
                : difference < 0
                ? 'bg-red-50 dark:bg-red-900/20'
                : 'bg-blue-50 dark:bg-blue-900/20'
            }`}
          >
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">Selisih:</span>
              <span
                className={`text-lg font-bold ${
                  difference === 0
                    ? 'text-green-600'
                    : difference < 0
                    ? 'text-red-600'
                    : 'text-blue-600'
                }`}
              >
                {difference > 0 ? '+' : ''}
                {difference} {selectedSparepart.unit}
              </span>
            </div>
            {difference !== 0 && selectedSparepart.current_stock > 0 && (
              <div className="text-sm text-gray-500 mt-1">
                Persentase:{' '}
                {((Math.abs(difference) / selectedSparepart.current_stock) * 100).toFixed(1)}%
              </div>
            )}
          </div>
        )}

        <Input
          label="Catatan"
          value={formData.notes}
          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          placeholder="Catatan opname (opsional)"
        />

        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" disabled={!formData.sparepart_id}>
            Simpan Opname
          </Button>
        </div>
      </form>
    </Modal>
  );
}
