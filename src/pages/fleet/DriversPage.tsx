import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Phone, MapPin, UserCircle } from 'lucide-react';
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
  useDrivers,
  useCreateDriver,
  useUpdateDriver,
  useDeleteDriver,
} from '../../hooks';
import type { Driver } from '../../types/database';
import { canEdit, canDelete, canCreate } from '../../lib/utils';
import { useAuthStore } from '../../stores/authStore';

export function DriversPage() {
  const user = useAuthStore((s) => s.user);
  const role = user?.role;
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Driver | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const itemsPerPage = 10;

  const { data: drivers, isLoading } = useDrivers();
  const createMutation = useCreateDriver();
  const updateMutation = useUpdateDriver();
  const deleteMutation = useDeleteDriver();

  const filtered = drivers?.filter((d) => {
    const matchSearch =
      d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.phone?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchStatus = !filterStatus || d.status === filterStatus;
    return matchSearch && matchStatus;
  });

  const totalPages = Math.ceil((filtered?.length || 0) / itemsPerPage);
  const paginated = filtered?.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const handleEdit = (d: Driver) => {
    setEditing(d);
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    await deleteMutation.mutateAsync(id);
    setShowDeleteConfirm(null);
  };

  const handleSave = async (data: Partial<Driver>) => {
    if (editing) {
      await updateMutation.mutateAsync({ id: editing.id, ...data });
    } else {
      await createMutation.mutateAsync(data);
    }
    setShowModal(false);
    setEditing(null);
  };

  if (isLoading) {
    return <Loading text="Memuat data sopir..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            Data Sopir
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            Kelola data sopir kendaraan
          </p>
        </div>
        {canCreate(role, 'master') && (
          <Button onClick={() => setShowModal(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Tambah Sopir
          </Button>
        )}
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <Input
                placeholder="Cari nama atau telepon sopir..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Select
              options={[
                { value: '', label: 'Semua Status' },
                { value: 'active', label: 'Aktif' },
                { value: 'inactive', label: 'Nonaktif' },
              ]}
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {paginated && paginated.length > 0 ? (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama Sopir</TableHead>
                <TableHead>Nomor HP</TableHead>
                <TableHead>Alamat</TableHead>
                <TableHead>Status</TableHead>
                <TableHead align="center">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginated.map((d) => (
                <TableRow key={d.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <UserCircle className="w-4 h-4 text-gray-400" />
                      <span className="font-medium">{d.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {d.phone && (
                      <div className="flex items-center gap-1">
                        <Phone className="w-3 h-3 text-gray-400" />
                        {d.phone}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    {d.address && (
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-gray-400" />
                        <span className="truncate max-w-xs">{d.address}</span>
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={d.status === 'active' ? 'success' : 'default'}>
                      {d.status === 'active' ? 'Aktif' : 'Nonaktif'}
                    </Badge>
                  </TableCell>
                  <TableCell align="center">
                    <div className="flex items-center justify-center gap-2">
                      {canEdit(role, 'master') && (
                        <Button variant="ghost" size="sm" onClick={() => handleEdit(d)}>
                          <Edit2 className="w-4 h-4" />
                        </Button>
                      )}
                      {canDelete(role, 'master') && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowDeleteConfirm(d.id)}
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
          icon={<UserCircle className="w-8 h-8" />}
          title="Tidak ada data sopir"
          description="Tambahkan sopir baru untuk memulai"
          action={
            canCreate(role, 'master') ? (
              <Button onClick={() => setShowModal(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Tambah Sopir
              </Button>
            ) : undefined
          }
        />
      )}

      <DriverFormModal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          setEditing(null);
        }}
        driver={editing}
        onSave={handleSave}
        isLoading={createMutation.isPending || updateMutation.isPending}
      />

      <Modal
        isOpen={!!showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(null)}
        title="Hapus Sopir"
        size="sm"
      >
        <div className="space-y-4">
          <Alert variant="warning">
            Data sopir yang dihapus tidak dapat dikembalikan.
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

interface DriverFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  driver: Driver | null;
  onSave: (data: Partial<Driver>) => void;
  isLoading?: boolean;
}

function DriverFormModal({
  isOpen,
  onClose,
  driver,
  onSave,
  isLoading,
}: DriverFormModalProps) {
  const [formData, setFormData] = useState({
    name: driver?.name || '',
    phone: driver?.phone || '',
    address: driver?.address || '',
    status: driver?.status || 'active',
  });

  useEffect(() => {
    setFormData({
      name: driver?.name || '',
      phone: driver?.phone || '',
      address: driver?.address || '',
      status: driver?.status || 'active',
    });
  }, [driver, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={driver ? 'Edit Sopir' : 'Tambah Sopir'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Nama Sopir"
          value={formData.name}
          onChange={(e) =>
            setFormData({ ...formData, name: e.target.value })
          }
          required
        />

        <Input
          label="Nomor HP"
          value={formData.phone}
          onChange={(e) =>
            setFormData({ ...formData, phone: e.target.value })
          }
        />

        <Input
          label="Alamat"
          value={formData.address}
          onChange={(e) =>
            setFormData({ ...formData, address: e.target.value })
          }
        />

        <Select
          label="Status"
          options={[
            { value: 'active', label: 'Aktif' },
            { value: 'inactive', label: 'Nonaktif' },
          ]}
          value={formData.status}
          onChange={(e) =>
            setFormData({ ...formData, status: e.target.value })
          }
        />

        <div className="flex justify-end gap-2 pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
          >
            Batal
          </Button>

          <Button
            type="submit"
            isLoading={isLoading}
          >
            {driver ? 'Simpan Perubahan' : 'Tambah Sopir'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}