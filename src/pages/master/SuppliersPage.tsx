import { useState, useEffect } from 'react';
import { Plus, Search, Edit2, Trash2, Phone, Mail, MapPin, Eye } from 'lucide-react';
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
  Badge,
  Loading,
  EmptyState,
  Alert,
} from '../../components/ui';
import {
  useSuppliers,
  useCreateSupplier,
  useUpdateSupplier,
  useDeleteSupplier,
} from '../../hooks';
import type { Supplier } from '../../types/database';
import { useToast } from '../../stores/toastStore';
import { useAuthStore } from '../../stores/authStore';
import { canEdit, canDelete, canCreate } from '../../lib/utils';

export function SuppliersPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);

  const { data: suppliers, isLoading } = useSuppliers();
  const createMutation = useCreateSupplier();
  const updateMutation = useUpdateSupplier();
  const deleteMutation = useDeleteSupplier();
  const toast = useToast();
  const user = useAuthStore((s) => s.user);
  const role = user?.role;

  const filteredData = suppliers?.filter(
    (s) =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.contact_person?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleEdit = (supplier: Supplier) => {
    setEditingSupplier(supplier);
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteMutation.mutateAsync(id);
      toast.success('Supplier berhasil dihapus');
      setShowDeleteConfirm(null);
    } catch (error: any) {
      toast.error(error.message || 'Gagal menghapus supplier');
    }
  };

  const handleSave = async (data: Partial<Supplier>) => {
    try {
      if (editingSupplier) {
        await updateMutation.mutateAsync({ id: editingSupplier.id, ...data });
        toast.success('Supplier berhasil diperbarui');
      } else {
        await createMutation.mutateAsync(data);
        toast.success('Supplier berhasil ditambahkan');
      }
      setShowModal(false);
      setEditingSupplier(null);
    } catch (error: any) {
      toast.error(error.message || 'Gagal menyimpan supplier');
    }
  };

  if (isLoading) {
    return <Loading text="Memuat data supplier..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            Data Supplier
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            Kelola data supplier sparepart
          </p>
        </div>
        {canCreate(role, 'master') && (
          <Button onClick={() => setShowModal(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Tambah Supplier
          </Button>
        )}
      </div>

      <Card>
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <Input
            placeholder="Cari nama atau kontak supplier..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {filteredData && filteredData.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama Supplier</TableHead>
                <TableHead>Contact Person</TableHead>
                <TableHead>Telepon</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Alamat</TableHead>
                <TableHead align="center">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredData.map((supplier) => (
                <TableRow key={supplier.id}>
                  <TableCell>
                    <p className="font-medium">{supplier.name}</p>
                  </TableCell>
                  <TableCell>{supplier.contact_person || '-'}</TableCell>
                  <TableCell>
                    {supplier.phone && (
                      <div className="flex items-center gap-1">
                        <Phone className="w-3 h-3 text-gray-400" />
                        {supplier.phone}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    {supplier.email && (
                      <div className="flex items-center gap-1">
                        <Mail className="w-3 h-3 text-gray-400" />
                        {supplier.email}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    {supplier.address && (
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-gray-400" />
                        <span className="truncate max-w-xs">{supplier.address}</span>
                      </div>
                    )}
                  </TableCell>
                  <TableCell align="center">
                    <div className="flex items-center justify-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(supplier)}
                        title="Detail"
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                      {canEdit(role, 'master') && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(supplier)}
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                      )}
                      {canDelete(role, 'master') && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowDeleteConfirm(supplier.id)}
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
            title="Tidak ada data supplier"
            description="Tambahkan supplier baru untuk memulai"
          />
        )}
      </Card>

      {/* Add/Edit Modal */}
      <SupplierFormModal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          setEditingSupplier(null);
        }}
        supplier={editingSupplier}
        onSave={handleSave}
        isLoading={createMutation.isPending || updateMutation.isPending}
      />

      {/* Delete Confirmation */}
      <Modal
        isOpen={!!showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(null)}
        title="Hapus Supplier"
        size="sm"
      >
        <div className="space-y-4">
          <Alert variant="warning">
            Data supplier yang dihapus tidak dapat dikembalikan.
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

interface SupplierFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  supplier: Supplier | null;
  onSave: (data: Partial<Supplier>) => void;
  isLoading?: boolean;
}

function SupplierFormModal({
  isOpen,
  onClose,
  supplier,
  onSave,
  isLoading,
}: SupplierFormModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    contact_person: '',
    phone: '',
    email: '',
    address: '',
  });

  useEffect(() => {
    if (isOpen) {
      setFormData({
        name: supplier?.name || '',
        contact_person: supplier?.contact_person || '',
        phone: supplier?.phone || '',
        email: supplier?.email || '',
        address: supplier?.address || '',
      });
    }
  }, [isOpen, supplier]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={supplier ? 'Edit Supplier' : 'Tambah Supplier'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Nama Supplier"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          required
        />
        <Input
          label="Contact Person"
          value={formData.contact_person}
          onChange={(e) => setFormData({ ...formData, contact_person: e.target.value })}
        />
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Telepon"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
          />
          <Input
            label="Email"
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          />
        </div>
        <Input
          label="Alamat"
          value={formData.address}
          onChange={(e) => setFormData({ ...formData, address: e.target.value })}
        />
        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" isLoading={isLoading}>
            {supplier ? 'Simpan Perubahan' : 'Tambah Supplier'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
