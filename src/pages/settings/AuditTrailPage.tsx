import { useState } from 'react';
import { Search, Calendar, User, Activity, Filter } from 'lucide-react';
import {
  Card,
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
  Badge,
  Loading,
  EmptyState,
  Pagination,
} from '../../components/ui';
import { useAuditLogs, useUsers } from '../../hooks';
import { formatDateTime } from '../../lib/utils';
import { clsx } from 'clsx';

export function AuditTrailPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [userFilter, setUserFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  const { data: auditLogs, isLoading } = useAuditLogs({
    startDate,
    endDate,
    user: userFilter,
    action: actionFilter,
  });
  const { data: users } = useUsers();

  const filteredData = auditLogs?.filter(
    (log) =>
      log.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.table_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.user?.full_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.ceil((filteredData?.length || 0) / itemsPerPage);
  const paginatedData = filteredData?.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const getActionBadge = (action: string) => {
    const variants: Record<string, 'success' | 'danger' | 'warning' | 'info' | 'default'> = {
      INSERT: 'success',
      UPDATE: 'warning',
      DELETE: 'danger',
      LOGIN: 'info',
      LOGOUT: 'default',
      APPROVE: 'success',
      REJECT: 'danger',
    };
    return variants[action] || 'default';
  };

  const getActionIcon = (action: string) => {
    const icons: Record<string, string> = {
      INSERT: 'Tambah',
      UPDATE: 'Edit',
      DELETE: 'Hapus',
      LOGIN: 'Login',
      LOGOUT: 'Logout',
      APPROVE: 'Approve',
      REJECT: 'Reject',
    };
    return icons[action] || action;
  };

  if (isLoading) {
    return <Loading text="Memuat audit trail..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            Audit Trail
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            Riwayat aktivitas sistem
          </p>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Input
              placeholder="Cari aktivitas..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <Select
              options={[
                { value: '', label: 'Semua User' },
                ...(users?.map((u) => ({ value: u.id, label: u.full_name })) || []),
              ]}
              value={userFilter}
              onChange={(e) => setUserFilter(e.target.value)}
            />
            <Select
              options={[
                { value: '', label: 'Semua Aksi' },
                { value: 'INSERT', label: 'Tambah' },
                { value: 'UPDATE', label: 'Edit' },
                { value: 'DELETE', label: 'Hapus' },
                { value: 'LOGIN', label: 'Login' },
                { value: 'LOGOUT', label: 'Logout' },
                { value: 'APPROVE', label: 'Approve' },
                { value: 'REJECT', label: 'Reject' },
              ]}
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
            />
            <div className="flex gap-2">
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                placeholder="Dari"
              />
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                placeholder="Sampai"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      {paginatedData && paginatedData.length > 0 ? (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Waktu</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Aksi</TableHead>
                <TableHead>Tabel</TableHead>
                <TableHead>Deskripsi</TableHead>
                <TableHead>IP</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedData.map((log) => (
                <TableRow key={log.id}>
                  <TableCell>
                    <span className="text-sm">{formatDateTime(log.created_at)}</span>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-medium">
                        {log.user?.full_name?.charAt(0) || '?'}
                      </div>
                      <div>
                        <p className="font-medium text-sm">{log.user?.full_name || log.user?.username || 'Unknown'}</p>
                        <p className="text-xs text-gray-500">
                          {log.user?.username ? `@${log.user.username}` : ''}
                          {log.role ? ` · ${log.role}` : ''}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={getActionBadge(log.action)}>
                      {getActionIcon(log.action)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <span className="font-mono text-sm">{log.table_name}</span>
                  </TableCell>
                  <TableCell>
                    <p className="text-sm text-gray-600 dark:text-gray-400 truncate max-w-xs">
                      {log.description || '-'}
                    </p>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-gray-500">{log.ip_address || '-'}</span>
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
        <Card>
          <EmptyState
            icon={<Activity className="w-8 h-8" />}
            title="Tidak ada data audit"
          />
        </Card>
      )}
    </div>
  );
}
