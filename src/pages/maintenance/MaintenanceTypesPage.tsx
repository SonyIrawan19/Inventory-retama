import { useState, useMemo, useEffect } from 'react';
import { Wrench, Plus, Edit2, Trash2, Search } from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { canEdit, canDelete, canCreate } from '../../lib/utils';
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
  Modal,
  Badge,
  Loading,
  EmptyState,
  Alert,
  Pagination,
} from '../../components/ui';
import {
  useMaintenanceTypes,
  useCreateMaintenanceType,
  useUpdateMaintenanceType,
  useDeleteMaintenanceType,
} from '../../hooks';
import type { MaintenanceTypeRow } from '../../types/database';

export function MaintenanceTypesPage() {
  const user = useAuthStore((s) => s.user);
  const role = user?.role;
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<MaintenanceTypeRow | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);

  const itemsPerPage = 10;

  const { data: maintenanceTypes, isLoading } = useMaintenanceTypes();
  const createMutation = useCreateMaintenanceType();
  const updateMutation = useUpdateMaintenanceType();
  const deleteMutation = useDeleteMaintenanceType();

  // Realtime client-side filter by name
  const filtered = useMemo(() => {
    if (!maintenanceTypes) return [];
    if (!searchQuery.trim()) return maintenanceTypes;
    const q = searchQuery.toLowerCase().trim();
    return maintenanceTypes.filter((t) => t.name.toLowerCase().includes(q));
  }, [maintenanceTypes, searchQuery]);

  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const paginatedData = filtered.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleEdit = (t: MaintenanceTypeRow) => {
    setEditing(t);
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    await deleteMutation.mutateAsync(id);
    setShowDeleteConfirm(null);
  };

  const handleSave = async (data: Partial<MaintenanceTypeRow>) => {
    if (editing) {
      await updateMutation.mutateAsync({ id: editing.id, data });
    } else {
      await createMutation.mutateAsync(data);
    }
    setShowModal(false);
    setEditing(null);
  };

  if (isLoading) {
    return <Loading text="Memuat data jenis maintenance..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            Jenis Maintenance
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            Kelola jenis maintenance kendaraan
          </p>
        </div>
        {canCreate(role, 'master') && (
          <Button onClick={() => setShowModal(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Tambah Jenis Maintenance
          </Button>
        )}
      </div>

      <Card padding="none">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              placeholder="Cari jenis maintenance..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="pl-10"
            />
          </div>
        </div>

        {paginatedData && paginatedData.length > 0 ? (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama</TableHead>
                  <TableHead>Deskripsi</TableHead>
                  <TableHead align="right">Interval (Hari)</TableHead>
                  <TableHead align="right">Interval (KM)</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead align="center">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedData.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Wrench className="w-4 h-4 text-gray-400" />
                        <span className="font-medium">{t.name}</span>
                      </div>
                    </TableCell>
                    <TableCell>{t.description || '-'}</TableCell>
                    <TableCell align="right">
                      {t.default_interval_days != null ? t.default_interval_days : '-'}
                    </TableCell>
                    <TableCell align="right">
                      {t.default_interval_km != null ? t.default_interval_km : '-'}
                    </TableCell>
                    <TableCell>
                      <Badge variant={t.is_active ? 'success' : 'default'}>
                        {t.is_active ? 'Aktif' : 'Nonaktif'}
                      </Badge>
                    </TableCell>
                    <TableCell align="center">
                      <div className="flex items-center justify-center gap-2">
                        {canEdit(role, 'master') && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(t)}
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                        )}
                        {canDelete(role, 'master') && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setShowDeleteConfirm(t.id)}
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
          </>
        ) : (
          <CardContent className="p-4">
            <EmptyState
              icon={<Wrench className="w-8 h-8" />}
              title="Tidak ada data jenis maintenance"
              description="Tambahkan jenis maintenance baru untuk memulai"
            />
          </CardContent>
        )}
      </Card>

      <MaintenanceTypeFormModal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          setEditing(null);
        }}
        maintenanceType={editing}
        onSave={handleSave}
        isLoading={createMutation.isPending || updateMutation.isPending}
      />

      <Modal
        isOpen={!!showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(null)}
        title="Hapus Jenis Maintenance"
        size="sm"
      >
        <div className="space-y-4">
          <Alert variant="warning">
            Data jenis maintenance yang dihapus tidak dapat dikembalikan.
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

interface MaintenanceTypeFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  maintenanceType: MaintenanceTypeRow | null;
  onSave: (data: Partial<MaintenanceTypeRow>) => void;
  isLoading?: boolean;
}

function MaintenanceTypeFormModal({
  isOpen,
  onClose,
  maintenanceType,
  onSave,
  isLoading,
}: MaintenanceTypeFormModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    default_interval_days: '' as number | '',
    default_interval_km: '' as number | '',
  });

  // Pre-fill form when editing (or reset when adding)
  useEffect(() => {
    if (isOpen) {
      setFormData({
        name: maintenanceType?.name || '',
        description: maintenanceType?.description || '',
        default_interval_days:
          maintenanceType?.default_interval_days != null
            ? maintenanceType.default_interval_days
            : '',
        default_interval_km:
          maintenanceType?.default_interval_km != null
            ? maintenanceType.default_interval_km
            : '',
      });
    }
  }, [isOpen, maintenanceType]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      name: formData.name,
      description: formData.description || null,
      default_interval_days:
        formData.default_interval_days === ''
          ? null
          : Number(formData.default_interval_days),
      default_interval_km:
        formData.default_interval_km === ''
          ? null
          : Number(formData.default_interval_km),
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={maintenanceType ? 'Edit Jenis Maintenance' : 'Tambah Jenis Maintenance'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Nama Jenis Maintenance"
          placeholder="Contoh: Ganti Oli Mesin, Ganti Kampas Rem"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          required
        />
        <Input
          label="Deskripsi"
          value={formData.description}
          onChange={(e) =>
            setFormData({ ...formData, description: e.target.value })
          }
        />
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Interval (Hari)"
            type="number"
            min={0}
            value={formData.default_interval_days}
            onChange={(e) =>
              setFormData({
                ...formData,
                default_interval_days:
                  e.target.value === '' ? '' : Number(e.target.value),
              })
            }
          />
          <Input
            label="Interval (KM)"
            type="number"
            min={0}
            value={formData.default_interval_km}
            onChange={(e) =>
              setFormData({
                ...formData,
                default_interval_km:
                  e.target.value === '' ? '' : Number(e.target.value),
              })
            }
          />
        </div>
        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" isLoading={isLoading}>
            {maintenanceType ? 'Simpan Perubahan' : 'Tambah'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
