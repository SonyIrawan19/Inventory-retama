import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Layout } from './components/layout';
import { ToastContainer } from './components/ui';
import { useAuth } from './hooks';
import { useAuthStore } from './stores/authStore';
import { useThemeStore } from './stores/themeStore';

// Pages
import { LoginPage, ForgotPasswordPage, SetupPage } from './pages/auth';
import { DashboardPage } from './pages/dashboard';
import { SparepartsPage, SuppliersPage, RacksPage, CategoriesPage, TruckTypesPage, SparepartTypesPage } from './pages/master';
import { SparepartCategoryPage } from './pages/master/SparepartCategoryPage';
import { StockInPage, StockOutPage, StockOpnamePage } from './pages/transactions';
import { VehiclesPage, DriversPage } from './pages/fleet';
import { VehicleHistoryPage } from './pages/fleet/VehicleHistoryPage';
import { MaintenancePage, ReminderPage, MaintenanceTypesPage } from './pages/maintenance';
import { ExpensesTruckPage, ExpensesOperationalPage } from './pages/expenses';
import {
  UsersPage,
  OnlineUsersPage,
  AuditTrailPage,
  SuspiciousActivitiesPage,
  CompanySettingsPage,
} from './pages/settings';
import { ReportsPage } from './pages/reports';

// Preserve queryClient across HMR to avoid cache loss + refetch flicker
const queryClient: QueryClient =
  (import.meta.hot?.data?.queryClient as QueryClient) ??
  new QueryClient({
    defaultOptions: {
      queries: {
        refetchOnWindowFocus: false,
        retry: 1,
      },
    },
  });

if (import.meta.hot) {
  import.meta.hot.data.queryClient = queryClient;
}

function AppRoutes() {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-100 dark:bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <Routes>
      {/* Public Routes */}
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to="/dashboard" /> : <LoginPage />}
      />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/setup" element={<SetupPage />} />

      {/* Protected Routes */}
      <Route element={<Layout />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route
          path="/spareparts"
          element={<SparepartsPage />}
        />
        <Route
          path="/spareparts/ban"
          element={<SparepartCategoryPage kind="ban" />}
        />
        <Route
          path="/spareparts/oli"
          element={<SparepartCategoryPage kind="oli" />}
        />
        <Route
          path="/spareparts/filter"
          element={<SparepartCategoryPage kind="filter" />}
        />
        <Route
          path="/suppliers"
          element={
            user?.role === 'owner' || user?.role === 'admin' ? (
              <SuppliersPage />
            ) : (
              <Navigate to="/dashboard" />
            )
          }
        />
        <Route
          path="/rak-gudang"
          element={
            user?.role === 'owner' || user?.role === 'admin' ? (
              <RacksPage />
            ) : (
              <Navigate to="/dashboard" />
            )
          }
        />
        <Route
          path="/kategori"
          element={
            user?.role === 'owner' || user?.role === 'admin' ? (
              <CategoriesPage />
            ) : (
              <Navigate to="/dashboard" />
            )
          }
        />
        <Route
          path="/jenis-truck"
          element={
            user?.role === 'owner' || user?.role === 'admin' ? (
              <TruckTypesPage />
            ) : (
              <Navigate to="/dashboard" />
            )
          }
        />
        <Route
          path="/jenis-sparepart"
          element={
            user?.role === 'owner' || user?.role === 'admin' ? (
              <SparepartTypesPage />
            ) : (
              <Navigate to="/dashboard" />
            )
          }
        />
        <Route
          path="/barang-masuk"
          element={
            user?.role === 'owner' || user?.role === 'admin' ? (
              <StockInPage />
            ) : (
              <Navigate to="/dashboard" />
            )
          }
        />
        <Route path="/barang-keluar" element={<StockOutPage />} />
        <Route
          path="/stok-opname"
          element={
            user?.role === 'owner' || user?.role === 'admin' ? (
              <StockOpnamePage />
            ) : (
              <Navigate to="/dashboard" />
            )
          }
        />
        {/* Fleet */}
        <Route path="/data-kendaraan" element={<VehiclesPage />} />
        <Route path="/data-kendaraan/:id/riwayat" element={<VehicleHistoryPage />} />
        <Route path="/data-sopir" element={<DriversPage />} />
        {/* Maintenance */}
        <Route
          path="/maintenance"
          element={<MaintenancePage />}
        />
        <Route path="/reminder" element={<ReminderPage />} />
        <Route
          path="/jenis-maintenance"
          element={
            user?.role === 'owner' || user?.role === 'admin' ? (
              <MaintenanceTypesPage />
            ) : (
              <Navigate to="/dashboard" />
            )
          }
        />
        {/* Expenses */}
        <Route
          path="/pengeluaran-truck"
          element={<ExpensesTruckPage />}
        />
        <Route
          path="/pengeluaran-operasional"
          element={<ExpensesOperationalPage />}
        />
        <Route
          path="/user-management"
          element={
            user?.role === 'owner' ? <UsersPage /> : <Navigate to="/dashboard" />
          }
        />
        <Route
          path="/user-online"
          element={
            user?.role === 'owner' ? <OnlineUsersPage /> : <Navigate to="/dashboard" />
          }
        />
        <Route
          path="/audit-trail"
          element={
            user?.role === 'owner' || user?.role === 'admin' ? (
              <AuditTrailPage />
            ) : (
              <Navigate to="/dashboard" />
            )
          }
        />
        <Route
          path="/aktivitas-mencurigakan"
          element={
            user?.role === 'owner' ? (
              <SuspiciousActivitiesPage />
            ) : (
              <Navigate to="/dashboard" />
            )
          }
        />
        <Route path="/laporan" element={<ReportsPage />} />
        <Route
          path="/pengaturan"
          element={
            user?.role === 'owner' ? (
              <CompanySettingsPage />
            ) : (
              <Navigate to="/dashboard" />
            )
          }
        />
      </Route>

      {/* Redirect */}
      <Route path="/" element={<Navigate to="/dashboard" />} />
      <Route path="/logout" element={<LogoutHandler />} />
      <Route path="*" element={<Navigate to="/dashboard" />} />
    </Routes>
  );
}

function LogoutHandler() {
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      await logout();
      navigate('/login', { replace: true });
    })();
  }, [logout, navigate]);

  return null;
}

function App() {
  const theme = useThemeStore((s) => s.theme);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppRoutes />
        <ToastContainer />
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
