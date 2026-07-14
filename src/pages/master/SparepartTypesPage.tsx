import { useState } from 'react';
import { Plus, Edit2, Trash2, Boxes } from 'lucide-react';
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
  useSparepartTypes,
  useCreateSparepartType,
  useUpdateSparepartType,
  useDeleteSparepartType,
} from '../../hooks';
import type { SparepartType } from '../../types/database';

export function SparepartTypesPage() {
  const user = useAuthStore((s) => s.user);
  const role = user?.role;
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<SparepartType | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);

  const { data: sparepartTypes, isLoading } = useSparepartTypes();
  const createMutation = useCreateSparepartType();
  const updateMutation = useUpdateSparepartType();
  const deleteMutation = useDeleteSparepartType();

  const filtered = sparepartTypes?.filter((t) =>
    t.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleEdit = (t: SparepartType) => {
    setEditing(t);
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    await deleteMutation.mutateAsync(id);
    setShowDeleteConfirm(null);
  };

  const handleSave = async (data: Partial<SparepartType>) => {
    if (editing) {
      await updateMutation.mutateAsync({ id: editing.id, ...data });
    } else {
      await createMutation.mutateAsync(data);
    }
    setShowModal(false);
    setEditing(null);
  };

  if (isLoading) {
    return <Loading text="Memuat data jenis sparepart..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            Jenis Sparepart
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            Kelola kategori jenis sparepart (Mesin, Gardan, Persneleng, Rem, dll)
          </p>
        </div>
        {canCreate(role, 'master') && (
        <Button onClick={() => setShowModal(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Tambah Jenis Sparepart
        </Button>
        )}
      </div>

      <Card>
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <Input
            placeholder="Cari jenis sparepart..."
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
                      <Boxes className="w-4 h-4 text-gray-400" />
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
            icon={<Boxes className="w-8 h-8" />}
            title="Tidak ada data jenis sparepart"
            description="Tambahkan jenis sparepart baru untuk memulai"
          />
        )}
      </Card>

      <SparepartTypeFormModal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          setEditing(null);
        }}
        sparepartType={editing}
        onSave={handleSave}
        isLoading={createMutation.isPending || updateMutation.isPending}
      />

      <Modal
        isOpen={!!showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(null)}
        title="Hapus Jenis Sparepart"
        size="sm"
      >
        <div className="space-y-4">
          <Alert variant="warning">
            Data jenis sparepart yang dihapus tidak dapat dikembalikan. Sparepart yang
            terkait akan kehilangan relasi jenis sparepart.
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

interface SparepartTypeFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  sparepartType: SparepartType | null;
  onSave: (data: Partial<SparepartType>) => void;
  isLoading?: boolean;
}

function SparepartTypeFormModal({
  isOpen,
  onClose,
  sparepartType,
  onSave,
  isLoading,
}: SparepartTypeFormModalProps) {
  const [formData, setFormData] = useState({
    name: sparepartType?.name || '',
    description: sparepartType?.description || '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={sparepartType ? 'Edit Jenis Sparepart' : 'Tambah Jenis Sparepart'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Nama Jenis Sparepart"
          placeholder="Contoh: Mesin, Gardan, Persneleng, Rem"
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
            {sparepartType ? 'Simpan Perubahan' : 'Tambah'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
