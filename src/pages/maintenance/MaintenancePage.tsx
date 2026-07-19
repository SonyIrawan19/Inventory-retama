import { useState } from 'react';
import { Plus, Trash2, Wrench, Droplet, Filter as FilterIcon, Eye, History, Replace, CalendarClock, Edit2 } from 'lucide-react';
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
  useMaintenanceRecords,
  useCreateMaintenance,
  useUpdateMaintenance,
  useDeleteMaintenance,
  useVehicles,
  useDrivers,
  useTruckTypes,
  useSpareparts,
  useSparepartTypes,
  useMaintenanceTypes,
} from '../../hooks';
import { formatDate, formatCurrency, canEdit, canDelete, canCreate, getMaintenanceStatusLabel } from '../../lib/utils';
import { useAuthStore } from '../../stores/authStore';
import { clsx } from 'clsx';
import type { MaintenanceType, MaintenanceStatus } from '../../types/database';
import { SparepartUsageTab } from './SparepartUsageTab';
import { SparepartReplacementTab } from './SparepartReplacementTab';
import { ServiceScheduleTab } from './ServiceScheduleTab';

type MainTab = 'maintenance' | 'usage' | 'replacement' | 'service';

const MAIN_TABS: { type: MainTab; label: string; icon: React.ReactNode }[] = [
  { type: 'maintenance', label: 'Maintenance', icon: <Wrench className="w-4 h-4" /> },
  { type: 'usage', label: 'Riwayat Pemakaian Sparepart', icon: <History className="w-4 h-4" /> },
  { type: 'replacement', label: 'Riwayat Penggantian Sparepart', icon: <Replace className="w-4 h-4" /> },
  { type: 'service', label: 'Jadwal Service', icon: <CalendarClock className="w-4 h-4" /> },
];

const MAINT_TABS: {
  type: MaintenanceType | 'all';
  label: string;
  icon: React.ReactNode;
}[] = [
  { type: 'all', label: 'Semua', icon: <Wrench className="w-4 h-4" /> },

  { type: 'oli_mesin', label: 'Ganti Oli Mesin', icon: <Droplet className="w-4 h-4" /> },
  { type: 'oli_gardan', label: 'Ganti Oli Gardan', icon: <Droplet className="w-4 h-4" /> },
  { type: 'oli_persneleng', label: 'Ganti Oli Persneleng', icon: <Droplet className="w-4 h-4" /> },
  { type: 'filter', label: 'Ganti Filter', icon: <FilterIcon className="w-4 h-4" /> },
  { type: 'kampas_rem', label: 'Ganti Kampas Rem', icon: <Wrench className="w-4 h-4" /> },
  { type: 'kampas_kopling', label: 'Ganti Kampas Kopling', icon: <Wrench className="w-4 h-4" /> },
  { type: 'ban', label: 'Ganti Ban', icon: <Wrench className="w-4 h-4" /> },
  { type: 'aki', label: 'Ganti Aki', icon: <Wrench className="w-4 h-4" /> },
  { type: 'v_belt', label: 'Ganti V-Belt', icon: <Wrench className="w-4 h-4" /> },
  { type: 'bearing', label: 'Ganti Bearing', icon: <Wrench className="w-4 h-4" /> },
  { type: 'lampu', label: 'Ganti Lampu', icon: <Wrench className="w-4 h-4" /> },
  { type: 'shockbreaker', label: 'Ganti Shockbreaker', icon: <Wrench className="w-4 h-4" /> },
  { type: 'radiator', label: 'Ganti Radiator', icon: <Wrench className="w-4 h-4" /> },
  { type: 'water_pump', label: 'Ganti Water Pump', icon: <Wrench className="w-4 h-4" /> },
  { type: 'selang', label: 'Ganti Selang', icon: <Wrench className="w-4 h-4" /> },
  { type: 'sparepart_lainnya', label: 'Ganti Sparepart Lain', icon: <Wrench className="w-4 h-4" /> },
];

export function MaintenancePage() {
  const user = useAuthStore((s) => s.user);
  const role = user?.role;

  const [activeMainTab, setActiveMainTab] = useState<MainTab>('maintenance');
  const [activeTab, setActiveTab] = useState<MaintenanceType | 'all'>('all');

  const [searchQuery, setSearchQuery] = useState('');
  const [filterSparepartType, setFilterSparepartType] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editTarget, setEditTarget] = useState<any>(null);
  const [showDetail, setShowDetail] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);

  const itemsPerPage = 10;

  const { data: records, isLoading } = useMaintenanceRecords({
    type: activeTab === 'all' ? undefined : activeTab,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
  });

  const { data: vehicles } = useVehicles();
  const { data: drivers } = useDrivers();
  const { data: truckTypes } = useTruckTypes();
  const { data: spareparts } = useSpareparts();
  const { data: sparepartTypes } = useSparepartTypes();
  const { data: maintenanceTypes } = useMaintenanceTypes();

  const createMutation = useCreateMaintenance();
  const updateMutation = useUpdateMaintenance();
  const deleteMutation = useDeleteMaintenance();

  const filtered = records?.filter((r) => {
    const matchSearch =
      r.invoice_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.vehicle?.police_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.driver?.name?.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchSearch) return false;

    if (filterSparepartType) {
      const hasType = r.items?.some(
        (it: any) => it.sparepart?.sparepart_type_id === filterSparepartType
      );

      if (!hasType) return false;
    }

    return true;
  });

  // lanjutkan kode di bawah...

  const totalPages = Math.ceil((filtered?.length || 0) / itemsPerPage);
  const paginated = filtered?.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const handleDelete = async (id: string) => {
    await deleteMutation.mutateAsync(id);
    setShowDeleteConfirm(null);
  };

  const detailRecord = records?.find((r) => r.id === showDetail);

  if (isLoading && activeMainTab === 'maintenance') {
    return <Loading text="Memuat data maintenance..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Maintenance</h1>
          <p className="text-gray-500 dark:text-gray-400">Catat dan pantau maintenance kendaraan</p>
        </div>
        {activeMainTab === 'maintenance' && canCreate(role, 'transaction') && (
          <Button onClick={() => setShowModal(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Tambah Maintenance
          </Button>
        )}
      </div>

      {/* Main Tabs */}
      <Card>
        <CardContent className="p-2">
          <div className="flex flex-col sm:flex-row gap-1 overflow-x-auto">
            {MAIN_TABS.map((tab) => (
              <button
                key={tab.type}
                onClick={() => { setActiveMainTab(tab.type); setCurrentPage(1); }}
                className={clsx(
                  'flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap',
                  activeMainTab === tab.type
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                )}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Tab Content */}
      {activeMainTab === 'maintenance' && (
        <>
          {/* Sub-menu tabs for maintenance types */}
          <Card>
            <CardContent className="p-2">
              <div className="flex flex-col sm:flex-row gap-1 overflow-x-auto">
                {MAINT_TABS.map((tab) => (
                  <button
                    key={tab.type}
                    onClick={() => { setActiveTab(tab.type); setCurrentPage(1); }}
                    className={clsx(
                      'flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap',
                      activeTab === tab.type
                        ? 'bg-blue-600 text-white'
                        : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                    )}
                  >
                    {tab.icon}
                    {tab.label}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Filters */}
          <Card>
            <CardContent className="p-4">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1">
                  <Input
                    placeholder="Cari nomor nota, polisi, atau sopir..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <Select
                  options={[{ value: '', label: 'Semua Jenis Sparepart' }, ...(sparepartTypes?.map((t) => ({ value: t.id, label: t.name })) || [])]}
                  value={filterSparepartType}
                  onChange={(e) => setFilterSparepartType(e.target.value)}
                />
                <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              </div>
            </CardContent>
          </Card>

          {paginated && paginated.length > 0 ? (
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nomor Nota</TableHead>
                    <TableHead>Tanggal</TableHead>
                    <TableHead>Nomor Polisi</TableHead>
                    <TableHead>Sopir</TableHead>
                    <TableHead>Jenis Truck</TableHead>
                    <TableHead>Kilometer</TableHead>
                    <TableHead>Teknisi</TableHead>
                    <TableHead align="right">Biaya</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead align="center">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginated.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell><span className="font-mono text-sm">{r.invoice_number}</span></TableCell>
                      <TableCell>{formatDate(r.maintenance_date)}</TableCell>
                      <TableCell><span className="font-medium">{r.vehicle?.police_number || '-'}</span></TableCell>
                      <TableCell>{r.driver?.name || '-'}</TableCell>
                      <TableCell><Badge variant="info">{r.truck_type?.name || '-'}</Badge></TableCell>
                      <TableCell align="right">{r.kilometer ? r.kilometer.toLocaleString('id-ID') : '-'} KM</TableCell>
                      <TableCell>{r.technician || '-'}</TableCell>
                      <TableCell align="right">{r.cost ? formatCurrency(r.cost) : '-'}</TableCell>
                      <TableCell><Badge variant={r.status === 'completed' ? 'success' : r.status === 'pending' ? 'warning' : r.status === 'in_progress' ? 'info' : 'danger'}>{getMaintenanceStatusLabel(r.status)}</Badge></TableCell>
                      <TableCell align="center">
                        <div className="flex items-center justify-center gap-2">
                          <Button variant="ghost" size="sm" onClick={() => setShowDetail(r.id)}><Eye className="w-4 h-4" /></Button>
                          {canEdit(role, 'transaction') && <Button variant="ghost" size="sm" onClick={() => setEditTarget(r)}><Edit2 className="w-4 h-4 text-blue-500" /></Button>}
                          {canDelete(role, 'transaction') && <Button variant="ghost" size="sm" onClick={() => setShowDeleteConfirm(r.id)}><Trash2 className="w-4 h-4 text-red-500" /></Button>}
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
              icon={<Wrench className="w-8 h-8" />}
              title="Tidak ada data maintenance"
              description={`Belum ada data ${MAINT_TABS.find((t) => t.type === activeTab)?.label}`}
              action={canCreate(role, 'transaction') ? <Button onClick={() => setShowModal(true)}><Plus className="w-4 h-4 mr-2" /> Tambah Maintenance</Button> : undefined}
            />
          )}

            <MaintenanceFormModal
            isOpen={showModal}
            onClose={() => setShowModal(false)}
            defaultType={activeTab === 'all' ? 'oli_mesin' : activeTab}
            vehicles={vehicles || []}
            drivers={drivers || []}
            truckTypes={truckTypes || []}
            spareparts={spareparts || []}
            onSave={async (payload) => {
              await createMutation.mutateAsync(payload);
              setShowModal(false);
            }}
            isLoading={createMutation.isPending}
          />

          {/* Edit Modal */}
          {editTarget && (
            <MaintenanceFormModal
              key={editTarget.id}
              isOpen={!!editTarget}
              onClose={() => setEditTarget(null)}
              defaultType={editTarget.type}
              vehicles={vehicles || []}
              drivers={drivers || []}
              truckTypes={truckTypes || []}
              spareparts={spareparts || []}
              maintenanceTypes={maintenanceTypes || []}
              editData={editTarget}
              onSave={async (payload) => {
                await updateMutation.mutateAsync({ id: editTarget.id, record: payload.record, items: payload.items });
                setEditTarget(null);
              }}
              isLoading={updateMutation.isPending}
            />
          )}

          {/* Detail Modal */}
          <Modal isOpen={!!showDetail} onClose={() => setShowDetail(null)} title={`Detail Maintenance - ${detailRecord?.invoice_number || ''}`} size="lg">
            {detailRecord && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div><p className="text-sm text-gray-500">Tanggal</p><p className="font-medium">{formatDate(detailRecord.maintenance_date)}</p></div>
                  <div><p className="text-sm text-gray-500">Jenis</p><p className="font-medium capitalize">{MAINT_TABS.find((t) => t.type === detailRecord.type)?.label}</p></div>
                  <div><p className="text-sm text-gray-500">Nomor Polisi</p><p className="font-medium">{detailRecord.vehicle?.police_number || '-'}</p></div>
                  <div><p className="text-sm text-gray-500">Sopir</p><p className="font-medium">{detailRecord.driver?.name || '-'}</p></div>
                  <div><p className="text-sm text-gray-500">Jenis Truck</p><p className="font-medium">{detailRecord.truck_type?.name || '-'}</p></div>
                  {detailRecord.kilometer != null && <div><p className="text-sm text-gray-500">Kilometer</p><p className="font-medium">{detailRecord.kilometer.toLocaleString('id-ID')} KM</p></div>}
                  {detailRecord.technician && <div><p className="text-sm text-gray-500">Teknisi</p><p className="font-medium">{detailRecord.technician}</p></div>}
                  {detailRecord.cost != null && <div><p className="text-sm text-gray-500">Biaya</p><p className="font-medium">{formatCurrency(detailRecord.cost)}</p></div>}
                  <div><p className="text-sm text-gray-500">Status</p><Badge variant={detailRecord.status === 'completed' ? 'success' : detailRecord.status === 'pending' ? 'warning' : 'info'}>{getMaintenanceStatusLabel(detailRecord.status)}</Badge></div>
                  {detailRecord.notes && <div><p className="text-sm text-gray-500">Keterangan</p><p className="font-medium">{detailRecord.notes}</p></div>}
                </div>
                <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                  <h4 className="font-medium mb-2">Sparepart yang Digunakan</h4>
                  {detailRecord.items && detailRecord.items.length > 0 ? (
                    <Table>
                      <TableHeader>
                        <TableRow><TableHead>Sparepart</TableHead><TableHead>Kode</TableHead><TableHead align="right">Jumlah</TableHead><TableHead align="right">Harga Beli</TableHead><TableHead align="right">Subtotal</TableHead></TableRow>
                      </TableHeader>
                      <TableBody>
                        {detailRecord.items.map((item) => (
                          <TableRow key={item.id}>
                            <TableCell>{item.sparepart?.name || '-'}</TableCell>
                            <TableCell><span className="font-mono text-sm">{item.sparepart?.code}</span></TableCell>
                            <TableCell align="right">{item.quantity} {item.sparepart?.unit}</TableCell>
                            <TableCell align="right">{formatCurrency(item.sparepart?.buy_price || 0)}</TableCell>
                            <TableCell align="right">{formatCurrency(item.quantity * (item.sparepart?.buy_price || 0))}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  ) : <p className="text-sm text-gray-500">Tidak ada item sparepart</p>}
                </div>
              </div>
            )}
          </Modal>

          <Modal isOpen={!!showDeleteConfirm} onClose={() => setShowDeleteConfirm(null)} title="Hapus Maintenance" size="sm">
            <div className="space-y-4">
              <Alert variant="warning">Data maintenance yang dihapus tidak dapat dikembalikan. Stok sparepart yang sudah berkurang tidak akan dikembalikan otomatis.</Alert>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowDeleteConfirm(null)}>Batal</Button>
                <Button variant="danger" onClick={() => showDeleteConfirm && handleDelete(showDeleteConfirm)} isLoading={deleteMutation.isPending}>Hapus</Button>
              </div>
            </div>
          </Modal>
        </>
      )}

      {activeMainTab === 'usage' && <SparepartUsageTab />}
      {activeMainTab === 'replacement' && <SparepartReplacementTab />}
      {activeMainTab === 'service' && <ServiceScheduleTab />}
    </div>
  );
}

interface MaintenanceFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultType: MaintenanceType;

  vehicles: {
    id: string;
    police_number: string;
    truck_type_id: string | null;
    driver_id: string | null;
    truck_type?: { name: string } | null;
    driver?: { name: string } | null;
  }[];

  drivers: {
    id: string;
    name: string;
  }[];

  truckTypes: {
    id: string;
    name: string;
  }[];

  spareparts: {
    id: string;
    code: string;
    name: string;
    current_stock: number;
    unit: string;
    buy_price: number;
  }[];

  maintenanceTypes?: {
    id: string;
    name: string;
  }[];

  editData?: any;

  onSave: (payload: {
    record: {
      invoice_number: string;
      vehicle_id: string;
      driver_id: string | null;
      truck_type_id: string | null;

      type: MaintenanceType;
      maintenance_type_id: string | null;

      maintenance_date: string;
      kilometer: number | null;
      technician: string | null;
      cost: number | null;
      status: MaintenanceStatus;
      notes: string | null;
    };

    items: {
      sparepart_id: string;
      quantity: number;
    }[];
  }) => void;

  isLoading?: boolean;
}

function MaintenanceFormModal({
  isOpen, onClose, defaultType, vehicles, drivers, truckTypes, spareparts, maintenanceTypes, editData, onSave, isLoading,
}: MaintenanceFormModalProps) {
  const [formData, setFormData] = useState({
    invoice_number: editData?.invoice_number || `MNT-${Date.now().toString().slice(-6)}`,
    vehicle_id: editData?.vehicle_id || '',
    driver_id: editData?.driver_id || '',
    truck_type_id: editData?.truck_type_id || '',
    type: editData?.type || defaultType,
    maintenance_date: editData?.maintenance_date || new Date().toISOString().split('T')[0],
    kilometer: editData?.kilometer || 0,
    technician: editData?.technician || '',
    cost: editData?.cost || 0,
    status: editData?.status || ('completed' as MaintenanceStatus),
    notes: editData?.notes || '',
  });
  const [items, setItems] = useState<{ sparepart_id: string; quantity: number }[]>(
    editData?.items?.length > 0
      ? editData.items.map((it: any) => ({ sparepart_id: it.sparepart_id, quantity: it.quantity }))
      : [{ sparepart_id: '', quantity: 1 }]
  );
  const [error, setError] = useState('');

  const handleVehicleChange = (vehicleId: string) => {
    const v = vehicles.find((v) => v.id === vehicleId);
    setFormData({ ...formData, vehicle_id: vehicleId, driver_id: v?.driver_id || '', truck_type_id: v?.truck_type_id || '' });
  };

  const addItem = () => setItems([...items, { sparepart_id: '', quantity: 1 }]);
  const removeItem = (index: number) => setItems(items.filter((_, i) => i !== index));
  const updateItem = (index: number, field: 'sparepart_id' | 'quantity', value: string | number) =>
    setItems(items.map((it, i) => (i === index ? { ...it, [field]: value } : it)));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!formData.vehicle_id) { setError('Pilih kendaraan terlebih dahulu'); return; }
    const validItems = items.filter((it) => it.sparepart_id && it.quantity > 0);
    if (validItems.length === 0) { setError('Tambahkan minimal satu sparepart'); return; }
    for (const it of validItems) {
      const sp = spareparts.find((s) => s.id === it.sparepart_id);
      if (sp && it.quantity > sp.current_stock) { setError(`Stok ${sp.name} tidak cukup (tersisa ${sp.current_stock} ${sp.unit})`); return; }
    }
    onSave({
      record: {
      invoice_number: formData.invoice_number,
      vehicle_id: formData.vehicle_id,
      driver_id: formData.driver_id || null,
      truck_type_id: formData.truck_type_id || null,

      type: formData.type,
      maintenance_type_id: null,

      maintenance_date: formData.maintenance_date,
      kilometer: formData.kilometer ? Number(formData.kilometer) : null,
      technician: formData.technician || null,
      cost: formData.cost ? Number(formData.cost) : null,
      status: formData.status,
      notes: formData.notes || null,
    },
    items: validItems,
  });
};

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={editData ? 'Edit Maintenance' : 'Tambah Maintenance'} size="xl">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <Alert variant="error">{error}</Alert>}
        <div className="grid grid-cols-2 gap-4">
          <Input label="Nomor Nota" value={formData.invoice_number} onChange={(e) => setFormData({ ...formData, invoice_number: e.target.value })} required />
          {maintenanceTypes && maintenanceTypes.length > 0 ? (
            <Select label="Jenis Maintenance" options={[{ value: '', label: 'Pilih Jenis' }, ...maintenanceTypes.map((t) => ({ value: t.id, label: t.name }))]} value={editData?.maintenance_type_id || ''} onChange={(e) => setFormData({ ...formData, type: defaultType })} />
          ) : (
            <Select label="Jenis Maintenance" options={MAINT_TABS.map((t) => ({ value: t.type, label: t.label }))} value={formData.type} onChange={(e) => setFormData({ ...formData, type: e.target.value as MaintenanceType })} />
          )}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Input label="Tanggal Maintenance" type="date" value={formData.maintenance_date} onChange={(e) => setFormData({ ...formData, maintenance_date: e.target.value })} required />
          <Select label="Nomor Polisi (Kendaraan)" options={[{ value: '', label: 'Pilih Kendaraan' }, ...vehicles.map((v) => ({ value: v.id, label: v.police_number }))]} value={formData.vehicle_id} onChange={(e) => handleVehicleChange(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Select label="Nama Sopir" options={[{ value: '', label: 'Pilih Sopir' }, ...drivers.map((d) => ({ value: d.id, label: d.name }))]} value={formData.driver_id} onChange={(e) => setFormData({ ...formData, driver_id: e.target.value })} />
          <Select label="Jenis Truck" options={[{ value: '', label: 'Pilih Jenis Truck' }, ...truckTypes.map((t) => ({ value: t.id, label: t.name }))]} value={formData.truck_type_id} onChange={(e) => setFormData({ ...formData, truck_type_id: e.target.value })} />
        </div>
        <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-medium">Barang / Sparepart yang Digunakan</h4>
            <Button type="button" variant="outline" size="sm" onClick={addItem}><Plus className="w-4 h-4 mr-1" /> Tambah Item</Button>
          </div>
          <div className="space-y-3">
            {items.map((item, index) => {
              const sp = spareparts.find((s) => s.id === item.sparepart_id);
              return (
                <div key={index} className="flex flex-col sm:flex-row gap-3 items-start sm:items-end">
                  <div className="flex-1 w-full">
                    <Select label={index === 0 ? 'Sparepart' : undefined} options={[{ value: '', label: 'Pilih Sparepart' }, ...spareparts.map((s) => ({ value: s.id, label: `${s.code} - ${s.name} (Stok: ${s.current_stock} ${s.unit})` }))]} value={item.sparepart_id} onChange={(e) => updateItem(index, 'sparepart_id', e.target.value)} />
                  </div>
                  <div className="w-full sm:w-28">
                    <Input label={index === 0 ? 'Jumlah' : undefined} type="number" min={1} value={item.quantity} onChange={(e) => updateItem(index, 'quantity', Number(e.target.value))} />
                  </div>
                  {sp && <span className="text-xs text-gray-500 pb-2 whitespace-nowrap">Stok: {sp.current_stock} {sp.unit}</span>}
                  {items.length > 1 && <Button type="button" variant="ghost" size="sm" onClick={() => removeItem(index)} className="text-red-500"><Trash2 className="w-4 h-4" /></Button>}
                </div>
              );
            })}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Input label="Kilometer (KM)" type="number" min={0} value={formData.kilometer} onChange={(e) => setFormData({ ...formData, kilometer: Number(e.target.value) })} placeholder="Contoh: 150000" />
          <Input label="Teknisi" value={formData.technician} onChange={(e) => setFormData({ ...formData, technician: e.target.value })} placeholder="Nama teknisi" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Input label="Biaya (Rp)" type="number" min={0} value={formData.cost} onChange={(e) => setFormData({ ...formData, cost: Number(e.target.value) })} placeholder="0" />
          <Select label="Status" options={[{ value: 'pending', label: 'Menunggu' }, { value: 'in_progress', label: 'Sedang Dikerjakan' }, { value: 'completed', label: 'Selesai' }, { value: 'cancelled', label: 'Dibatalkan' }]} value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value as MaintenanceStatus })} />
        </div>
        <Input label="Keterangan" value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} />
        <Alert variant="info">Saat disimpan, stok sparepart akan berkurang otomatis dan tercatat sebagai barang keluar.</Alert>
        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={onClose}>Batal</Button>
          <Button type="submit" isLoading={isLoading}>{editData ? 'Update Maintenance' : 'Simpan Maintenance'}</Button>
        </div>
      </form>
    </Modal>
  );
}
