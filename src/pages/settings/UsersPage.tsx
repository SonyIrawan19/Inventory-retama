import { useState } from 'react';
import { Plus, Search, Edit2, Key, UserCheck, UserX, Shield, Trash2 } from 'lucide-react';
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
import { useUsers, useCreateUser, useUpdateUser, useAuth } from '../../hooks';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { formatDate, getRoleLabel } from '../../lib/utils';
import { useToast } from '../../stores/toastStore';
import type { UserProfile } from '../../types/database';

export function UsersPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UserProfile | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [resetPasswordUserId, setResetPasswordUserId] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetError, setResetError] = useState('');
  const { user: currentUser } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data: users, isLoading } = useUsers();
  const createMutation = useCreateUser();
  const updateMutation = useUpdateUser();

  const filteredData = users?.filter((u) => {
    const matchesSearch =
      u.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.username?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = !roleFilter || u.role === roleFilter;
    const matchesStatus = !statusFilter || u.status === statusFilter;
    return matchesSearch && matchesRole && matchesStatus;
  });

  const handleEdit = (user: UserProfile) => {
    setEditingUser(user);
    setShowModal(true);
  };

  const handleSave = async (data: Partial<UserProfile> & { password?: string }) => {
    if (editingUser) {
      try {
        const { password, ...updateData } = data;
        await updateMutation.mutateAsync({ id: editingUser.id, ...updateData });
        if (password) {
          const { error: pwdError } = await supabase.auth.admin.updateUser(editingUser.id, { password });
          if (pwdError) throw new Error(`Gagal mengubah password: ${pwdError.message}`);
        }
        toast.success('User berhasil diperbarui');
        setShowModal(false);
        setEditingUser(null);
      } catch (error: any) {
        toast.error(error.message || 'Gagal memperbarui user');
      }
    } else {
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const accessToken = sessionData.session?.access_token;
        if (!accessToken) {
          throw new Error('Sesi tidak ditemukan. Silakan login kembali.');
        }

        const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/signup-owner`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${accessToken}`,
            'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
          },
          body: JSON.stringify({
            email: data.email,
            password: data.password,
            full_name: data.full_name,
            username: data.username,
            phone: data.phone,
            position: data.position,
            role: data.role,
          }),
        });

        const result = await response.json();

        if (!response.ok || result.error) {
          throw new Error(result.error || `Gagal membuat user (HTTP ${response.status})`);
        }

        toast.success(result.message || 'User berhasil ditambahkan');
        await queryClient.invalidateQueries({ queryKey: ['users'] });
        setShowModal(false);
        setEditingUser(null);
      } catch (error: any) {
        toast.error(error.message || 'Gagal menambahkan user');
      }
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (!accessToken) {
        throw new Error('Sesi tidak ditemukan. Silakan login kembali.');
      }

      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/delete-user`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
          'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
        },
        body: JSON.stringify({ user_id: deleteTarget.id }),
      });

      const result = await response.json();

      if (!response.ok || result.error) {
        throw new Error(result.error || `Gagal menghapus user (HTTP ${response.status})`);
      }

      toast.success('User berhasil dihapus');
      await queryClient.invalidateQueries({ queryKey: ['users'] });
      setDeleteTarget(null);
    } catch (error: any) {
      toast.error(error.message || 'Gagal menghapus user');
    } finally {
      setDeleting(false);
    }
  };

  const handleToggleStatus = async (user: UserProfile) => {
    const newStatus = user.status === 'active' ? 'inactive' : 'active';
    await updateMutation.mutateAsync({ id: user.id, status: newStatus });
  };

  const handleResetPassword = async () => {
    if (!resetPasswordUserId) return;
    if (newPassword.length < 8) {
      setResetError('Password minimal 8 karakter');
      return;
    }
    try {
      const { error } = await supabase.auth.admin.updateUser(
        resetPasswordUserId,
        { password: newPassword }
      );
      if (error) throw error;
      try {
        await supabase.rpc('log_audit_action', {
          p_action: 'RESET_PASSWORD',
          p_table_name: 'user_profiles',
          p_record_id: resetPasswordUserId,
          p_description: `Reset password for user`,
          p_data_before: null,
          p_data_after: null,
        });
      } catch {}
      toast.success('Password berhasil diganti');
      setResetPasswordUserId(null);
      setNewPassword('');
      setResetError('');
    } catch (error: any) {
      setResetError(error.message || 'Gagal mengganti password');
    }
  };

  if (isLoading) {
    return <Loading text="Memuat data user..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            Manajemen User
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            Kelola pengguna sistem
          </p>
        </div>
        <Button onClick={() => setShowModal(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Tambah User
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <Input
                placeholder="Cari nama, email, atau username..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Select
              options={[
                { value: '', label: 'Semua Role' },
                { value: 'owner', label: 'Owner' },
                { value: 'admin', label: 'Admin Gudang' },
                { value: 'employee', label: 'Karyawan' },
              ]}
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            />
            <Select
              options={[
                { value: '', label: 'Semua Status' },
                { value: 'active', label: 'Aktif' },
                { value: 'inactive', label: 'Nonaktif' },
              ]}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-lg bg-purple-50 dark:bg-purple-900/20">
                <Shield className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Owner</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {users?.filter((u) => u.role === 'owner').length || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20">
                <Shield className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Admin</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {users?.filter((u) => u.role === 'admin').length || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-lg bg-green-50 dark:bg-green-900/20">
                <Shield className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Karyawan</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {users?.filter((u) => u.role === 'employee').length || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Table */}
      {filteredData && filteredData.length > 0 ? (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama</TableHead>
                <TableHead>Username</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Tanggal Dibuat</TableHead>
                <TableHead>Login Terakhir</TableHead>
                <TableHead align="center">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredData.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-sm font-medium">
                        {user.full_name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-medium">{user.full_name}</p>
                        <p className="text-xs text-gray-500">{user.phone || '-'}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{user.username || '-'}</TableCell>
                  <TableCell>{user.email || '-'}</TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        user.role === 'owner'
                          ? 'danger'
                          : user.role === 'admin'
                          ? 'info'
                          : 'default'
                      }
                    >
                      {getRoleLabel(user.role)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={user.status === 'active' ? 'success' : 'danger'}>
                      {user.status === 'active' ? 'Aktif' : 'Nonaktif'}
                    </Badge>
                  </TableCell>
                  <TableCell>{formatDate(user.created_at)}</TableCell>
                  <TableCell>{user.last_login ? formatDate(user.last_login) : (user.last_activity ? formatDate(user.last_activity) : '-')}</TableCell>
                  <TableCell align="center">
                    <div className="flex items-center justify-center gap-1">
                      <Button variant="ghost" size="sm" onClick={() => handleEdit(user)}>
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleToggleStatus(user)}
                      >
                        {user.status === 'active' ? (
                          <UserX className="w-4 h-4 text-red-500" />
                        ) : (
                          <UserCheck className="w-4 h-4 text-green-500" />
                        )}
                      </Button>
                      {currentUser?.role === 'owner' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setResetPasswordUserId(user.id);
                            setNewPassword('');
                            setResetError('');
                          }}
                        >
                          <Key className="w-4 h-4" />
                        </Button>
                      )}
                      {currentUser?.role === 'owner' && user.id !== currentUser?.id && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteTarget(user)}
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
        </Card>
      ) : (
        <Card>
          <EmptyState title="Tidak ada data user" />
        </Card>
      )}

      {/* Add/Edit Modal */}
      <UserFormModal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          setEditingUser(null);
        }}
        user={editingUser}
        onSave={handleSave}
        isLoading={createMutation.isPending || updateMutation.isPending}
      />

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Konfirmasi Hapus User"
        size="sm"
      >
        <div className="space-y-4">
          <Alert variant="error">
            Yakin ingin menghapus user ini? Tindakan ini tidak dapat dibatalkan. Semua data terkait user akan dihapus permanen.
          </Alert>
          {deleteTarget && (
            <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg text-sm space-y-1">
              <div className="flex justify-between">
                <span className="text-gray-500">Nama:</span>
                <span className="font-medium">{deleteTarget.full_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Email:</span>
                <span className="font-medium">{deleteTarget.email || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Role:</span>
                <span className="font-medium">{getRoleLabel(deleteTarget.role)}</span>
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)}>
              Batal
            </Button>
            <Button
              type="button"
              variant="danger"
              isLoading={deleting}
              onClick={handleDelete}
            >
              Hapus
            </Button>
          </div>
        </div>
      </Modal>

      {/* Reset Password Modal */}
      <Modal
        isOpen={!!resetPasswordUserId}
        onClose={() => {
          setResetPasswordUserId(null);
          setNewPassword('');
          setResetError('');
        }}
        title="Reset Password"
        size="sm"
      >
        <div className="space-y-4">
          <Alert variant="info">
            Masukkan password baru untuk akun ini. Password akan dienkripsi secara otomatis.
          </Alert>
          {resetError && <Alert variant="error">{resetError}</Alert>}
          <Input
            label="Password Baru"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Minimal 8 karakter"
            required
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => {
              setResetPasswordUserId(null);
              setNewPassword('');
              setResetError('');
            }}>
              Batal
            </Button>
            <Button onClick={handleResetPassword} disabled={newPassword.length < 8}>
              Simpan Password Baru
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

interface UserFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile | null;
  onSave: (data: Partial<UserProfile> & { password?: string }) => Promise<void>;
  isLoading?: boolean;
}

function UserFormModal({ isOpen, onClose, user, onSave, isLoading }: UserFormModalProps) {
  const [formData, setFormData] = useState({
    full_name: user?.full_name || '',
    email: user?.email || '',
    username: user?.username || '',
    phone: user?.phone || '',
    position: user?.position || '',
    role: user?.role || 'employee',
    status: user?.status || 'active',
    password: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.full_name || !formData.email || (!user && !formData.password)) return;
    setSubmitting(true);
    try {
      await onSave(formData);
    } catch {
      // Error toast already shown by handleSave
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={user ? 'Edit User' : 'Tambah User'} size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Nama Lengkap"
            value={formData.full_name}
            onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
            required
          />
          <Input
            label="Email"
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            required
            disabled={!!user}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Username"
            value={formData.username}
            onChange={(e) => setFormData({ ...formData, username: e.target.value })}
          />
          <Input
            label="Nomor HP"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Select
            label="Role"
            options={[
              { value: 'owner', label: 'Owner' },
              { value: 'admin', label: 'Admin Gudang' },
              { value: 'employee', label: 'Karyawan' },
            ]}
            value={formData.role}
            onChange={(e) => setFormData({ ...formData, role: e.target.value as 'owner' | 'admin' | 'employee' })}
            required
          />
          <Select
            label="Status"
            options={[
              { value: 'active', label: 'Aktif' },
              { value: 'inactive', label: 'Nonaktif' },
            ]}
            value={formData.status}
            onChange={(e) => setFormData({ ...formData, status: e.target.value as 'active' | 'inactive' })}
            required
          />
        </div>

        <Input
          label="Jabatan"
          value={formData.position}
          onChange={(e) => setFormData({ ...formData, position: e.target.value })}
          placeholder="Contoh: Staff Gudang, Supervisor"
        />

        {!user && (
          <Input
            label="Password"
            type="password"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            required={!user}
            helperText="Minimal 8 karakter"
          />
        )}

        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" isLoading={isLoading || submitting}>
            {user ? 'Simpan Perubahan' : 'Tambah User'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
