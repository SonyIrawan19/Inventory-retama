import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Edit2, Trash2, TruckIcon, History } from 'lucide-react';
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
  useVehicles,
  useTruckTypes,
  useDrivers,
  useCreateVehicle,
  useUpdateVehicle,
  useDeleteVehicle,
} from '../../hooks';
import type { Vehicle } from '../../types/database';
import { canEdit, canDelete, canCreate } from '../../lib/utils';
import { useAuthStore } from '../../stores/authStore';

export function VehiclesPage() {
  const user = useAuthStore((s) => s.user);
  const role = user?.role;
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTruckType, setFilterTruckType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Vehicle | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const itemsPerPage = 10;

  const { data: vehicles, isLoading } = useVehicles({
    search: searchQuery,
    truckType: filterTruckType,
    status: filterStatus,
  });
  const { data: truckTypes } = useTruckTypes();
  const { data: drivers } = useDrivers();
  const createMutation = useCreateVehicle();
  const updateMutation = useUpdateVehicle();
  const deleteMutation = useDeleteVehicle();

  const totalPages = Math.ceil((vehicles?.length || 0) / itemsPerPage);
  const paginated = vehicles?.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const handleEdit = (v: Vehicle) => {
    setEditing(v);
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    await deleteMutation.mutateAsync(id);
    setShowDeleteConfirm(null);
  };

  const handleSave = async (data: Partial<Vehicle>) => {
    const payload = {
      ...data,
      year: data.year ? Number(data.year) : null,
    };
    if (editing) {
      await updateMutation.mutateAsync({ id: editing.id, ...payload });
    } else {
      await createMutation.mutateAsync(payload);
    }
    setShowModal(false);
    setEditing(null);
  };

  if (isLoading) {
    return <Loading text="Memuat data kendaraan..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            Data Kendaraan
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            Kelola data kendaraan / truck
          </p>
        </div>
        {canCreate(role, 'master') && (
          <Button onClick={() => setShowModal(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Tambah Kendaraan
          </Button>
        )}
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <Input
                placeholder="Cari nomor polisi atau merk..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Select
              options={[{ value: '', label: 'Semua Jenis Truck' }, ...(truckTypes?.map((t) => ({ value: t.id, label: t.name })) || [])]}
              value={filterTruckType}
              onChange={(e) => setFilterTruckType(e.target.value)}
            />
            <Select
              options={[
                { value: '', label: 'Semua Status' },
                { value: 'active', label: 'Aktif' },
                { value: 'maintenance', label: 'Maintenance' },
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
                <TableHead>Nomor Polisi</TableHead>
                <TableHead>Jenis Truck</TableHead>
                <TableHead>Merk Truck</TableHead>
                <TableHead>Tahun</TableHead>
                <TableHead>Sopir</TableHead>
                <TableHead>Status</TableHead>
                <TableHead align="center">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginated.map((v) => (
                <TableRow key={v.id}>
                  <TableCell>
                    <span className="font-mono font-medium">{v.police_number}</span>
                  </TableCell>
                  <TableCell>
                    <Badge variant="info">{v.truck_type?.name || '-'}</Badge>
                  </TableCell>
                  <TableCell>{v.truck_brand || '-'}</TableCell>
                  <TableCell>{v.year || '-'}</TableCell>
                  <TableCell>{v.driver?.name || '-'}</TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        v.status === 'active'
                          ? 'success'
                          : v.status === 'maintenance'
                          ? 'warning'
                          : 'default'
                      }
                    >
                      {v.status === 'active'
                        ? 'Aktif'
                        : v.status === 'maintenance'
                        ? 'Maintenance'
                        : 'Nonaktif'}
                    </Badge>
                  </TableCell>
                  <TableCell align="center">
                    <div className="flex items-center justify-center gap-2">
                      <Button variant="ghost" size="sm" onClick={() => navigate(`/data-kendaraan/${v.id}/riwayat`)} title="Lihat Riwayat">
                        <History className="w-4 h-4 text-blue-500" />
                      </Button>
                      {canEdit(role, 'master') && (
                        <Button variant="ghost" size="sm" onClick={() => handleEdit(v)}>
                          <Edit2 className="w-4 h-4" />
                        </Button>
                      )}
                      {canDelete(role, 'master') && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowDeleteConfirm(v.id)}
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
          icon={<TruckIcon className="w-8 h-8" />}
          title="Tidak ada data kendaraan"
          description="Tambahkan kendaraan baru untuk memulai"
          action={
            <Button onClick={() => setShowModal(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Tambah Kendaraan
            </Button>
          }
        />
      )}

      <VehicleFormModal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          setEditing(null);
        }}
        vehicle={editing}
        onSave={handleSave}
        truckTypes={truckTypes || []}
        drivers={drivers || []}
        isLoading={createMutation.isPending || updateMutation.isPending}
      />

      <Modal
        isOpen={!!showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(null)}
        title="Hapus Kendaraan"
        size="sm"
      >
        <div className="space-y-4">
          <Alert variant="warning">
            Data kendaraan yang dihapus tidak dapat dikembalikan.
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

interface VehicleFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  vehicle: Vehicle | null;
  onSave: (data: Partial<Vehicle>) => void;
  truckTypes: { id: string; name: string }[];
  drivers: { id: string; name: string }[];
  isLoading?: boolean;
}

function VehicleFormModal({
  isOpen,
  onClose,
  vehicle,
  onSave,
  truckTypes,
  drivers,
  isLoading,
}: VehicleFormModalProps) {
  const [formData, setFormData] = useState({
    police_number: vehicle?.police_number || '',
    truck_type_id: vehicle?.truck_type_id || '',
    truck_brand: vehicle?.truck_brand || '',
    year: vehicle?.year || '',
    driver_id: vehicle?.driver_id || '',
    status: vehicle?.status || 'active',
    notes: vehicle?.notes || '',
  });

  useEffect(() => {
    setFormData({
      police_number: vehicle?.police_number || '',
      truck_type_id: vehicle?.truck_type_id || '',
      truck_brand: vehicle?.truck_brand || '',
      year: vehicle?.year || '',
      driver_id: vehicle?.driver_id || '',
      status: vehicle?.status || 'active',
      notes: vehicle?.notes || '',
    });
  }, [vehicle, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...formData,
      year: formData.year ? Number(formData.year) : null,
      truck_type_id: formData.truck_type_id || null,
      driver_id: formData.driver_id || null,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={vehicle ? 'Edit Kendaraan' : 'Tambah Kendaraan'}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Nomor Polisi"
            placeholder="Contoh: B 1234 ABC"
            value={formData.police_number}
            onChange={(e) => setFormData({ ...formData, police_number: e.target.value })}
            required
          />
          <Select
            label="Jenis Truck"
            options={[
              { value: '', label: 'Pilih Jenis Truck' },
              ...truckTypes.map((t) => ({ value: t.id, label: t.name })),
            ]}
            value={formData.truck_type_id}
            onChange={(e) => setFormData({ ...formData, truck_type_id: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Merk Truck"
            value={formData.truck_brand}
            onChange={(e) => setFormData({ ...formData, truck_brand: e.target.value })}
          />
          <Input
            label="Tahun"
            type="number"
            value={formData.year}
            onChange={(e) => setFormData({ ...formData, year: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Select
            label="Nama Sopir"
            options={[
              { value: '', label: 'Pilih Sopir' },
              ...drivers.map((d) => ({ value: d.id, label: d.name })),
            ]}
            value={formData.driver_id}
            onChange={(e) => setFormData({ ...formData, driver_id: e.target.value })}
          />
          <Select
            label="Status Kendaraan"
            options={[
              { value: 'active', label: 'Aktif' },
              { value: 'maintenance', label: 'Maintenance' },
              { value: 'inactive', label: 'Nonaktif' },
            ]}
            value={formData.status}
            onChange={(e) => setFormData({ ...formData, status: e.target.value })}
          />
        </div>

        <Input
          label="Catatan"
          value={formData.notes}
          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
        />

        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" isLoading={isLoading}>
            {vehicle ? 'Simpan Perubahan' : 'Tambah Kendaraan'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
