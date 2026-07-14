import { useState } from 'react';
import { Plus, Edit2, Trash2, Boxes, Search } from 'lucide-react';
import {
  Card,
  Button,
  Input,
  Modal,
  Badge,
  Loading,
  EmptyState,
  Alert,
} from '../../components/ui';
import { useCategories, useCreateCategory, useDeleteCategory } from '../../hooks';
import { canEdit, canCreate, canDelete } from '../../lib/utils';
import { useAuthStore } from '../../stores/authStore';
import { useToast } from '../../stores/toastStore';
import { supabase } from '../../lib/supabase';
import type { Category } from '../../types/database';

export function CategoriesPage() {
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const user = useAuthStore((s) => s.user);
  const role = user?.role;
  const toast = useToast();

  const { data: categories, isLoading } = useCategories();
  const createMutation = useCreateCategory();
  const deleteMutation = useDeleteCategory();

  const filtered = categories?.filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.description?.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  const handleEdit = (category: Category) => {
    setEditingCategory(category);
    setShowModal(true);
  };

  const handleSave = async (data: Partial<Category>) => {
    try {
      if (editingCategory) {
        // Inline update for existing category
        const { error } = await supabase
          .from('categories')
          .update({ name: data.name, description: data.description })
          .eq('id', editingCategory.id);
        if (error) throw error;
        toast.success('Kategori berhasil diperbarui');
      } else {
        await createMutation.mutateAsync(data);
        toast.success('Kategori berhasil ditambahkan');
      }
      setShowModal(false);
      setEditingCategory(null);
    } catch (error: any) {
      toast.error(error.message || 'Gagal menyimpan kategori');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleteError(null);
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      toast.success('Kategori berhasil dihapus');
      setDeleteTarget(null);
    } catch (error: any) {
      const msg = error?.message || '';
      if (msg.includes('foreign key') || msg.includes('violates') || msg.includes('constraint') || msg.includes('23503')) {
        setDeleteError('Kategori tidak dapat dihapus karena masih digunakan oleh data sparepart.');
      } else {
        setDeleteError(msg || 'Gagal menghapus kategori. Silakan coba lagi.');
      }
    }
  };

  if (isLoading) {
    return <Loading text="Memuat data kategori..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            Kategori Sparepart
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            Kelola kategori sparepart truk
          </p>
        </div>
        {canCreate(role, 'master') && (
          <Button onClick={() => { setEditingCategory(null); setShowModal(true); }}>
            <Plus className="w-4 h-4 mr-2" />
            Tambah Kategori
          </Button>
        )}
      </div>

      <Card>
        <div className="p-4">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <Input
              placeholder="Cari kategori..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
      </Card>

      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((category) => (
            <Card key={category.id} className="hover:shadow-lg transition-shadow">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20">
                    <Boxes className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-gray-100">
                      {category.name}
                    </p>
                    {category.description && (
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
                        {category.description}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {canEdit(role, 'master') && (
                    <Button variant="ghost" size="sm" onClick={() => handleEdit(category)}>
                      <Edit2 className="w-4 h-4" />
                    </Button>
                  )}
                  {canDelete(role, 'master') && (
                    <Button variant="ghost" size="sm" onClick={() => { setDeleteTarget(category); setDeleteError(null); }}>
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
            icon={<Boxes className="w-8 h-8" />}
            title="Tidak ada kategori"
            description="Tambahkan kategori baru untuk memulai"
          />
        </Card>
      )}

      <CategoryFormModal
        key={editingCategory?.id || 'new'}
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          setEditingCategory(null);
        }}
        category={editingCategory}
        onSave={handleSave}
        isLoading={createMutation.isPending}
      />

      <Modal
        isOpen={!!deleteTarget}
        onClose={() => { setDeleteTarget(null); setDeleteError(null); }}
        title="Hapus Kategori"
        size="sm"
      >
        <div className="space-y-4">
          {deleteError ? (
            <>
              <Alert variant="error">{deleteError}</Alert>
              <div className="flex justify-end">
                <Button variant="outline" onClick={() => { setDeleteTarget(null); setDeleteError(null); }}>
                  Tutup
                </Button>
              </div>
            </>
          ) : (
            <>
              <Alert variant="warning">
                Apakah Anda yakin ingin menghapus kategori <span className="font-semibold">{deleteTarget?.name}</span>? Tindakan ini tidak dapat dibatalkan.
              </Alert>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setDeleteTarget(null)}>Batal</Button>
                <Button variant="danger" onClick={handleDelete} isLoading={deleteMutation.isPending}>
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

interface CategoryFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  category: Category | null;
  onSave: (data: Partial<Category>) => void;
  isLoading?: boolean;
}

function CategoryFormModal({
  isOpen,
  onClose,
  category,
  onSave,
  isLoading,
}: CategoryFormModalProps) {
  const [formData, setFormData] = useState({
    name: category?.name || '',
    description: category?.description || '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={category ? 'Edit Kategori' : 'Tambah Kategori'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Nama Kategori"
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
            {category ? 'Simpan Perubahan' : 'Tambah Kategori'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
