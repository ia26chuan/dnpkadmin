import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { useEffect } from 'react';

// Layout
import DashboardLayout from '@/layouts/DashboardLayout';
import AuthLayout from '@/layouts/AuthLayout';

// Pages
import Login from '@/pages/Login';
import PinLogin from '@/pages/PinLogin';
import Register from '@/pages/Register';
import Dashboard from '@/pages/Dashboard';
import POS from '@/pages/POS';
import Products from '@/pages/Products';
import Tables from '@/pages/Tables';
import Clients from '@/pages/Clients';
import Suppliers from '@/pages/Suppliers';
import Expenses from '@/pages/Expenses';
import Reports from '@/pages/Reports';
import CashRegister from '@/pages/CashRegister';
import Users from '@/pages/Users';
import Settings from '@/pages/Settings';
import KitchenDisplay from '@/pages/KitchenDisplay';
import Analytics from '@/pages/Analytics';
import Coupons from '@/pages/Coupons';
import Reservations from '@/pages/Reservations';
import Events from '@/pages/Events';
import EventDetail from '@/pages/EventDetail';
import EventSelection from '@/pages/EventSelection';
import Stock from '@/pages/Stock';
import StockAnalytics from '@/pages/StockAnalytics';
import InvoiceUpload from '@/pages/InvoiceUpload';
import BarDisplay from '@/pages/BarDisplay';
import Tasks from '@/pages/Tasks';
import TaskManagement from '@/pages/TaskManagement';
import Loyalty from '@/pages/Loyalty';
import Modules from '@/pages/Modules';
import Roles from '@/pages/Roles';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuthStore();

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-cubo-orange border-t-transparent" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuthStore();

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

export default function App() {
  const { loadUser, isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (isAuthenticated) {
      loadUser().catch(() => {
        useAuthStore.getState().logout();
      });
    }
  }, [isAuthenticated, loadUser]);

  return (
    <Router>
      <Routes>
        {/* Public Routes */}
        <Route
          path="/login"
          element={
            <PublicRoute>
              <AuthLayout>
                <Login />
              </AuthLayout>
            </PublicRoute>
          }
        />
        <Route
          path="/register"
          element={
            <PublicRoute>
              <AuthLayout>
                <Register />
              </AuthLayout>
            </PublicRoute>
          }
        />
        <Route
          path="/pin-login"
          element={
            <PublicRoute>
              <PinLogin />
            </PublicRoute>
          }
        />
        <Route
          path="/select-event"
          element={
            <ProtectedRoute>
              <EventSelection />
            </ProtectedRoute>
          }
        />

        {/* Protected Routes */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="pos" element={<POS />} />
          <Route path="products" element={<Products />} />
          <Route path="tables" element={<Tables />} />
          <Route path="clients" element={<Clients />} />
          <Route path="suppliers" element={<Suppliers />} />
          <Route path="expenses" element={<Expenses />} />
          <Route path="reports" element={<Reports />} />
          <Route path="cash-register" element={<CashRegister />} />
          <Route path="users" element={<Users />} />
          <Route path="settings" element={<Settings />} />
          <Route path="kitchen" element={<KitchenDisplay />} />
          <Route path="bar" element={<BarDisplay />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="coupons" element={<Coupons />} />
          <Route path="reservations" element={<Reservations />} />
          <Route path="events" element={<Events />} />
          <Route path="events/:id" element={<EventDetail />} />
          <Route path="stock" element={<Stock />} />
          <Route path="stock/analytics" element={<StockAnalytics />} />
          <Route path="stock/invoices" element={<Stock />} />
          <Route path="stock/invoices/new" element={<InvoiceUpload />} />
          <Route path="tasks" element={<Tasks />} />
          <Route path="tasks/manage" element={<TaskManagement />} />
          <Route path="loyalty" element={<Loyalty />} />
          <Route path="modules" element={<Modules />} />
          <Route path="roles" element={<Roles />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}
