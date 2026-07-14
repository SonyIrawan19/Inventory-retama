import { useState } from 'react';
import { Plus, Edit2, Trash2, Archive } from 'lucide-react';
import {
  Card,
  Button,
  Input,
  Modal,
  Loading,
  EmptyState,
  Alert,
} from '../../components/ui';
import { useRacks, useCreateRack, useUpdateRack, useDeleteRack } from '../../hooks';
import { canEdit, canDelete, canCreate } from '../../lib/utils';
import { useAuthStore } from '../../stores/authStore';
import type { WarehouseRack } from '../../types/database';

export function RacksPage() {
  const [showModal, setShowModal] = useState(false);
  const [editingRack, setEditingRack] = useState<WarehouseRack | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);

  const user = useAuthStore((s) => s.user);
  const role = user?.role;

  const { data: racks, isLoading } = useRacks();
  const createMutation = useCreateRack();
  const updateMutation = useUpdateRack();
  const deleteMutation = useDeleteRack();

  const handleEdit = (rack: WarehouseRack) => {
    setEditingRack(rack);
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    await deleteMutation.mutateAsync(id);
    setShowDeleteConfirm(null);
  };

  const handleSave = async (data: Partial<WarehouseRack>) => {
    if (editingRack) {
      await updateMutation.mutateAsync({ id: editingRack.id, ...data });
    } else {
      await createMutation.mutateAsync(data);
    }
    setShowModal(false);
    setEditingRack(null);
  };

  if (isLoading) {
    return <Loading text="Memuat data rak..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            Rak Gudang
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            Kelola lokasi rak gudang
          </p>
        </div>
        {canCreate(role, 'master') && (
          <Button onClick={() => setShowModal(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Tambah Rak
          </Button>
        )}
      </div>

      {racks && racks.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {racks.map((rack) => (
            <Card key={rack.id} className="hover:shadow-lg transition-shadow">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20">
                    <Archive className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-gray-100">
                      {rack.code}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {rack.name}
                    </p>
                    {rack.location && (
                      <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                        {rack.location}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex gap-1">
                  {canEdit(role, 'master') && (
                    <Button variant="ghost" size="sm" onClick={() => handleEdit(rack)}>
                      <Edit2 className="w-4 h-4" />
                    </Button>
                  )}
                  {canDelete(role, 'master') && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowDeleteConfirm(rack.id)}
                    >
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={<Archive className="w-8 h-8" />}
            title="Tidak ada data rak"
            description="Tambahkan rak baru untuk memulai"
          />
        </Card>
      )}

      {/* Add/Edit Modal */}
      <RackFormModal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          setEditingRack(null);
        }}
        rack={editingRack}
        onSave={handleSave}
        isLoading={createMutation.isPending || updateMutation.isPending}
      />

      {/* Delete Confirmation */}
      <Modal
        isOpen={!!showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(null)}
        title="Hapus Rak"
        size="sm"
      >
        <div className="space-y-4">
          <Alert variant="warning">
            Data rak yang dihapus tidak dapat dikembalikan.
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

interface RackFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  rack: WarehouseRack | null;
  onSave: (data: Partial<WarehouseRack>) => void;
  isLoading?: boolean;
}

function RackFormModal({ isOpen, onClose, rack, onSave, isLoading }: RackFormModalProps) {
  const [formData, setFormData] = useState({
    code: rack?.code || '',
    name: rack?.name || '',
    location: rack?.location || '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={rack ? 'Edit Rak' : 'Tambah Rak'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Kode Rak"
          value={formData.code}
          onChange={(e) => setFormData({ ...formData, code: e.target.value })}
          placeholder="Contoh: RAK-001"
          required
        />
        <Input
          label="Nama Rak"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="Contoh: Rak Mesin"
          required
        />
        <Input
          label="Lokasi"
          value={formData.location}
          onChange={(e) => setFormData({ ...formData, location: e.target.value })}
          placeholder="Contoh: Gudang A, Baris 1"
        />
        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" isLoading={isLoading}>
            {rack ? 'Simpan Perubahan' : 'Tambah Rak'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
