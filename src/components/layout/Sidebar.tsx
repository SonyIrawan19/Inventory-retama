import { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { clsx } from 'clsx';
import {
  LayoutDashboard,
  Package,
  Users,
  TruckIcon,
  Building2,
  Archive,
  FileInput,
  FileOutput,
  AlertTriangle,
  BarChart3,
  Settings,
  FileText,
  History,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Boxes,
  Wrench,
  CalendarClock,
  DollarSign,
  UserCircle,
  Disc,
  Droplet,
  Filter as FilterIcon,
} from 'lucide-react';
import type { UserRole } from '../../types/database';

interface SidebarProps {
  role: UserRole;
  isOpen: boolean;
  onToggle: () => void;
}

interface NavItem {
  name: string;
  path: string;
  icon: React.ReactNode;
  roles: UserRole[];
  children?: NavItem[];
}

interface NavGroup {
  label: string;
  icon: React.ReactNode;
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    label: 'Master Data',
    icon: <Boxes className="w-5 h-5 shrink-0" />,
    items: [
      { name: 'Sparepart', path: '/spareparts', icon: <Package className="w-4 h-4 shrink-0" />, roles: ['owner', 'admin', 'employee'],
        children: [
          { name: 'Data Ban', path: '/spareparts/ban', icon: <Disc className="w-4 h-4 shrink-0" />, roles: ['owner', 'admin', 'employee'] },
          { name: 'Data Oli', path: '/spareparts/oli', icon: <Droplet className="w-4 h-4 shrink-0" />, roles: ['owner', 'admin', 'employee'] },
          { name: 'Data Filter', path: '/spareparts/filter', icon: <FilterIcon className="w-4 h-4 shrink-0" />, roles: ['owner', 'admin', 'employee'] },
        ],
      },
      { name: 'Supplier', path: '/suppliers', icon: <TruckIcon className="w-4 h-4 shrink-0" />, roles: ['owner', 'admin'] },
      { name: 'Kategori', path: '/kategori', icon: <Boxes className="w-4 h-4 shrink-0" />, roles: ['owner', 'admin'] },
      { name: 'Rak Gudang', path: '/rak-gudang', icon: <Archive className="w-4 h-4 shrink-0" />, roles: ['owner', 'admin'] },
      { name: 'Jenis Sparepart', path: '/jenis-sparepart', icon: <Boxes className="w-4 h-4 shrink-0" />, roles: ['owner', 'admin'] },
      { name: 'Jenis Truck', path: '/jenis-truck', icon: <TruckIcon className="w-4 h-4 shrink-0" />, roles: ['owner', 'admin'] },
      { name: 'Data Kendaraan', path: '/data-kendaraan', icon: <TruckIcon className="w-4 h-4 shrink-0" />, roles: ['owner', 'admin', 'employee'] },
      { name: 'Data Sopir', path: '/data-sopir', icon: <UserCircle className="w-4 h-4 shrink-0" />, roles: ['owner', 'admin', 'employee'] },
    ],
  },
  {
    label: 'Transaksi',
    icon: <FileInput className="w-5 h-5 shrink-0" />,
    items: [
      { name: 'Barang Masuk', path: '/barang-masuk', icon: <FileInput className="w-4 h-4 shrink-0" />, roles: ['owner', 'admin'] },
      { name: 'Barang Keluar', path: '/barang-keluar', icon: <FileOutput className="w-4 h-4 shrink-0" />, roles: ['owner', 'admin', 'employee'] },
      { name: 'Stok Opname', path: '/stok-opname', icon: <FileText className="w-4 h-4 shrink-0" />, roles: ['owner', 'admin'] },
    ],
  },
  {
    label: 'Operasional',
    icon: <Wrench className="w-5 h-5 shrink-0" />,
    items: [
      { name: 'Maintenance', path: '/maintenance', icon: <Wrench className="w-4 h-4 shrink-0" />, roles: ['owner', 'admin', 'employee'] },
      { name: 'Jenis Maintenance', path: '/jenis-maintenance', icon: <Wrench className="w-4 h-4 shrink-0" />, roles: ['owner', 'admin'] },
      { name: 'Reminder', path: '/reminder', icon: <CalendarClock className="w-4 h-4 shrink-0" />, roles: ['owner', 'admin', 'employee'] },
    ],
  },
  {
    label: 'Keuangan',
    icon: <DollarSign className="w-5 h-5 shrink-0" />,
    items: [
      { name: 'Pengeluaran Truck', path: '/pengeluaran-truck', icon: <DollarSign className="w-4 h-4 shrink-0" />, roles: ['owner', 'admin', 'employee'] },
      { name: 'Pengeluaran Operasional', path: '/pengeluaran-operasional', icon: <DollarSign className="w-4 h-4 shrink-0" />, roles: ['owner', 'admin', 'employee'] },
    ],
  },
  {
    label: 'Monitoring',
    icon: <BarChart3 className="w-5 h-5 shrink-0" />,
    items: [
      { name: 'User Online', path: '/user-online', icon: <Users className="w-4 h-4 shrink-0" />, roles: ['owner'] },
      { name: 'Audit Trail', path: '/audit-trail', icon: <History className="w-4 h-4 shrink-0" />, roles: ['owner', 'admin'] },
      { name: 'Aktivitas Mencurigakan', path: '/aktivitas-mencurigakan', icon: <AlertTriangle className="w-4 h-4 shrink-0" />, roles: ['owner'] },
      { name: 'Laporan', path: '/laporan', icon: <BarChart3 className="w-4 h-4 shrink-0" />, roles: ['owner', 'admin', 'employee'] },
    ],
  },
  {
    label: 'Sistem',
    icon: <Settings className="w-5 h-5 shrink-0" />,
    items: [
      { name: 'User Management', path: '/user-management', icon: <Users className="w-4 h-4 shrink-0" />, roles: ['owner'] },
      { name: 'Pengaturan', path: '/pengaturan', icon: <Settings className="w-4 h-4 shrink-0" />, roles: ['owner'] },
    ],
  },
];

const dashboardItem: NavItem = {
  name: 'Dashboard',
  path: '/dashboard',
  icon: <LayoutDashboard className="w-5 h-5 shrink-0" />,
  roles: ['owner', 'admin', 'employee'],
};

const STORAGE_KEY = 'sidebar-expanded-groups';

export function Sidebar({ role, isOpen, onToggle }: SidebarProps) {
  const location = useLocation();

  // Determine which groups should be expanded by default based on current route
  const getDefaultExpanded = (): string[] => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    // Auto-expand the group containing the active route
    for (const group of navGroups) {
      if (group.items.some((item) => item.path === location.pathname)) {
        return [group.label];
      }
    }
    return [];
  };

  const [expandedGroups, setExpandedGroups] = useState<string[]>(getDefaultExpanded);

  // Persist expanded state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(expandedGroups));
    } catch {
      // ignore
    }
  }, [expandedGroups]);

  // Auto-expand group when route changes to a child
  useEffect(() => {
    for (const group of navGroups) {
      if (group.items.some((item) => item.path === location.pathname)) {
        setExpandedGroups((prev) => prev.includes(group.label) ? prev : [...prev, group.label]);
        break;
      }
    }
  }, [location.pathname]);

  const toggleGroup = (label: string) => {
    setExpandedGroups((prev) =>
      prev.includes(label) ? prev.filter((g) => g !== label) : [...prev, label]
    );
  };

  const isActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(path + '/');

  const filteredGroups = navGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => item.roles.includes(role)),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <aside
      className={clsx(
        'fixed left-0 top-0 h-full flex flex-col bg-gray-900 dark:bg-gray-950 text-white z-40',
        'transition-[width,transform] duration-300 ease-in-out overflow-hidden',
        isOpen
          ? 'w-64 translate-x-0'
          : 'w-64 -translate-x-full lg:translate-x-0 lg:w-16'
      )}
    >
      {/* Header */}
      <div className="flex items-center h-16 px-3 border-b border-gray-800 shrink-0 overflow-hidden">
        <div className={clsx('flex items-center gap-3 min-w-0 flex-1', !isOpen && 'lg:justify-center')}>
          <span className="font-bold text-blue-400 text-lg shrink-0">R</span>
          <span
            className={clsx(
              'font-bold text-sm truncate transition-all duration-300',
              !isOpen && 'lg:hidden'
            )}
          >
            Retama Inventory
          </span>
        </div>
        <button
          onClick={onToggle}
          className={clsx(
            'p-1.5 rounded-lg hover:bg-gray-800 transition-colors hidden lg:flex shrink-0',
            !isOpen && 'lg:hidden'
          )}
          aria-label="Collapse sidebar"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        {!isOpen && (
          <button
            onClick={onToggle}
            className="p-1.5 rounded-lg hover:bg-gray-800 transition-colors hidden lg:flex shrink-0"
            aria-label="Expand sidebar"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 min-h-0 px-2 py-3 space-y-0.5 overflow-y-auto overflow-x-hidden">
        {/* Dashboard - always on top */}
        <NavLink
          to={dashboardItem.path}
          title={dashboardItem.name}
          className={clsx(
            'flex items-center rounded-lg transition-all duration-200 overflow-hidden',
            isOpen ? 'gap-3 px-3 py-2.5' : 'lg:justify-center lg:px-0 lg:py-2.5 gap-3 px-3 py-2.5',
            isActive(dashboardItem.path)
              ? 'bg-blue-600 text-white hover:bg-blue-700'
              : 'text-gray-400 hover:text-white hover:bg-gray-800'
          )}
        >
          {dashboardItem.icon}
          <span
            className={clsx(
              'text-sm font-medium whitespace-nowrap transition-all duration-300 overflow-hidden',
              !isOpen && 'lg:hidden'
            )}
          >
            {dashboardItem.name}
          </span>
        </NavLink>

        <div className="!my-1 border-t border-gray-800/60" />

        {/* Accordion groups */}
        {filteredGroups.map((group) => {
          const isExpanded = expandedGroups.includes(group.label);
          const hasActiveChild = group.items.some((item) => isActive(item.path));

          return (
            <div key={group.label} className="space-y-0.5">
              <button
                onClick={() => toggleGroup(group.label)}
                title={group.label}
                className={clsx(
                  'flex items-center w-full rounded-lg transition-all duration-200 overflow-hidden',
                  isOpen ? 'gap-3 px-3 py-2.5' : 'lg:justify-center lg:px-0 lg:py-2.5 gap-3 px-3 py-2.5',
                  hasActiveChild
                    ? 'text-white'
                    : 'text-gray-400 hover:text-white hover:bg-gray-800'
                )}
              >
                {group.icon}
                <span
                  className={clsx(
                    'text-sm font-medium whitespace-nowrap transition-all duration-300 overflow-hidden flex-1 text-left',
                    !isOpen && 'lg:hidden'
                  )}
                >
                  {group.label}
                </span>
                <ChevronDown
                  className={clsx(
                    'w-4 h-4 shrink-0 transition-transform duration-300',
                    isExpanded ? 'rotate-0' : '-rotate-90',
                    !isOpen && 'lg:hidden'
                  )}
                />
              </button>

              {/* Submenu with smooth height transition */}
              <div
                className={clsx(
                  'transition-all duration-300 ease-in-out overflow-hidden',
                  isExpanded && isOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0',
                  !isOpen && 'lg:max-h-0 lg:opacity-0'
                )}
              >
                <div className="space-y-0.5 pl-3">
                  {group.items.map((item) => (
                    <div key={item.path}>
                      <NavLink
                        to={item.path}
                        title={item.name}
                        className={clsx(
                          'flex items-center rounded-lg transition-all duration-200 overflow-hidden',
                          'gap-2.5 px-3 py-2 ml-2',
                          isActive(item.path)
                            ? 'bg-blue-600 text-white hover:bg-blue-700'
                            : 'text-gray-400 hover:text-white hover:bg-gray-800'
                        )}
                      >
                        {item.icon}
                        <span className="text-sm font-medium whitespace-nowrap">
                          {item.name}
                        </span>
                      </NavLink>
                      {/* Render children submenu */}
                      {item.children && item.children.length > 0 && (
                        <div className="space-y-0.5 pl-3 mt-0.5">
                          {item.children.map((child) => (
                            <NavLink
                              key={child.path}
                              to={child.path}
                              title={child.name}
                              className={clsx(
                                'flex items-center rounded-lg transition-all duration-200 overflow-hidden',
                                'gap-2.5 px-3 py-2 ml-4',
                                isActive(child.path)
                                  ? 'bg-blue-600 text-white hover:bg-blue-700'
                                  : 'text-gray-400 hover:text-white hover:bg-gray-800'
                              )}
                            >
                              {child.icon}
                              <span className="text-sm font-medium whitespace-nowrap">
                                {child.name}
                              </span>
                            </NavLink>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="shrink-0 px-2 py-3 border-t border-gray-800">
        <NavLink
          to="/logout"
          title="Logout"
          className={clsx(
            'flex items-center rounded-lg transition-all duration-200 overflow-hidden',
            'text-gray-400 hover:text-white hover:bg-gray-800',
            isOpen ? 'gap-3 px-3 py-2.5' : 'lg:justify-center lg:px-0 lg:py-2.5 gap-3 px-3 py-2.5'
          )}
        >
          <LogOut className="w-5 h-5 shrink-0" />
          <span
            className={clsx(
              'text-sm font-medium whitespace-nowrap transition-all duration-300 overflow-hidden',
              !isOpen && 'lg:hidden'
            )}
          >
            Logout
          </span>
        </NavLink>
      </div>
    </aside>
  );
}
