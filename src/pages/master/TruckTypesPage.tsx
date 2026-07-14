import { useState } from 'react';
import { Plus, Edit2, Trash2, TruckIcon } from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { canEdit, canDelete, canCreate } from '../../lib/utils';
import {
  Card,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  Button,
  Input,
  Modal,
  Loading,
  EmptyState,
  Alert,
} from '../../components/ui';
import {
  useTruckTypes,
  useCreateTruckType,
  useUpdateTruckType,
  useDeleteTruckType,
} from '../../hooks';
import type { TruckType } from '../../types/database';

export function TruckTypesPage() {
  const user = useAuthStore((s) => s.user);
  const role = user?.role;
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<TruckType | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);

  const { data: truckTypes, isLoading } = useTruckTypes();
  const createMutation = useCreateTruckType();
  const updateMutation = useUpdateTruckType();
  const deleteMutation = useDeleteTruckType();

  const filtered = truckTypes?.filter((t) =>
    t.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleEdit = (t: TruckType) => {
    setEditing(t);
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    await deleteMutation.mutateAsync(id);
    setShowDeleteConfirm(null);
  };

  const handleSave = async (data: Partial<TruckType>) => {
    if (editing) {
      await updateMutation.mutateAsync({ id: editing.id, ...data });
    } else {
      await createMutation.mutateAsync(data);
    }
    setShowModal(false);
    setEditing(null);
  };

  if (isLoading) {
    return <Loading text="Memuat data jenis truck..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            Jenis Truck
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            Kelola data jenis truck (FAW, Nissan, Volvo, Foton, dll)
          </p>
        </div>
        {canCreate(role, 'master') && (
        <Button onClick={() => setShowModal(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Tambah Jenis Truck
        </Button>
        )}
      </div>

      <Card>
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <Input
            placeholder="Cari jenis truck..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {filtered && filtered.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama</TableHead>
                <TableHead>Deskripsi</TableHead>
                <TableHead align="center">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((t) => (
                <TableRow key={t.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <TruckIcon className="w-4 h-4 text-gray-400" />
                      <span className="font-medium">{t.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>{t.description || '-'}</TableCell>
                  <TableCell align="center">
                    <div className="flex items-center justify-center gap-2">
                      {canEdit(role, 'master') && (
                      <Button variant="ghost" size="sm" onClick={() => handleEdit(t)}>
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
        ) : (
          <EmptyState
            icon={<TruckIcon className="w-8 h-8" />}
            title="Tidak ada data jenis truck"
            description="Tambahkan jenis truck baru untuk memulai"
          />
        )}
      </Card>

      <TruckTypeFormModal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          setEditing(null);
        }}
        truckType={editing}
        onSave={handleSave}
        isLoading={createMutation.isPending || updateMutation.isPending}
      />

      <Modal
        isOpen={!!showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(null)}
        title="Hapus Jenis Truck"
        size="sm"
      >
        <div className="space-y-4">
          <Alert variant="warning">
            Data jenis truck yang dihapus tidak dapat dikembalikan. Sparepart yang
            terkait akan kehilangan relasi jenis truck.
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

interface TruckTypeFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  truckType: TruckType | null;
  onSave: (data: Partial<TruckType>) => void;
  isLoading?: boolean;
}

function TruckTypeFormModal({
  isOpen,
  onClose,
  truckType,
  onSave,
  isLoading,
}: TruckTypeFormModalProps) {
  const [formData, setFormData] = useState({
    name: truckType?.name || '',
    description: truckType?.description || '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={truckType ? 'Edit Jenis Truck' : 'Tambah Jenis Truck'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Nama Jenis Truck"
          placeholder="Contoh: FAW, Nissan, Volvo"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          required
        />
        <Input
          label="Deskripsi"
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
        />
        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" isLoading={isLoading}>
            {truckType ? 'Simpan Perubahan' : 'Tambah'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
