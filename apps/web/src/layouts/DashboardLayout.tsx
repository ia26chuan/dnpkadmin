import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { useEventStore } from '@/stores/eventStore';
import { useThemeStore } from '@/stores/themeStore';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Grid3X3,
  Users,
  Truck,
  Wallet,
  UserCog,
  Settings,
  ChefHat,
  Wine,
  LogOut,
  Menu,
  X,
  Tag,
  Calendar,
  ChevronDown,
  ChevronRight,
  Sun,
  Moon,
  ClipboardCheck,
  Award,
  Shield,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { clsx } from 'clsx';
import { useModuleStore } from '@/stores/moduleStore';

interface NavItem {
  name: string;
  href: string;
  icon: any;
  moduleCode?: string;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    label: 'Operaciones',
    items: [
      { name: 'Punto de Venta', href: '/pos', icon: ShoppingCart, moduleCode: 'pos' },
      { name: 'Productos', href: '/products', icon: Package, moduleCode: 'products' },
      { name: 'Stock', href: '/stock', icon: Package, moduleCode: 'stock' },
      { name: 'Caja', href: '/cash-register', icon: Wallet, moduleCode: 'cash-register' },
    ],
  },
  {
    label: 'Salón',
    items: [
      { name: 'Mesas', href: '/tables', icon: Grid3X3, moduleCode: 'tables' },
      { name: 'Cocina', href: '/kitchen', icon: ChefHat, moduleCode: 'kitchen' },
      { name: 'Barra', href: '/bar', icon: Wine, moduleCode: 'bar' },
      { name: 'Reservas', href: '/reservations', icon: Calendar, moduleCode: 'reservations' },
    ],
  },
  {
    label: 'Personas',
    items: [
      { name: 'Clientes', href: '/clients', icon: Users, moduleCode: 'clients' },
      { name: 'Proveedores', href: '/suppliers', icon: Truck, moduleCode: 'suppliers' },
      { name: 'Usuarios', href: '/users', icon: UserCog, moduleCode: 'users' },
      { name: 'Roles', href: '/roles', icon: Shield, moduleCode: 'users' },
    ],
  },
  {
    label: 'Gestión',
    items: [
      { name: 'Eventos', href: '/events', icon: Calendar, moduleCode: 'events' },
      { name: 'Cupones', href: '/coupons', icon: Tag, moduleCode: 'coupons' },
      { name: 'Tareas', href: '/tasks', icon: ClipboardCheck, moduleCode: 'tasks' },
      { name: 'Fidelización', href: '/loyalty', icon: Award, moduleCode: 'loyalty' },
      { name: 'Gastos', href: '/expenses', icon: Wallet, moduleCode: 'expenses' },
    ],
  },
];

export default function DashboardLayout() {
  const { user, business, logout } = useAuthStore();
  const { selectedEvent } = useEventStore();
  const { isDark, toggleTheme } = useThemeStore();
  const { fetchActiveModules, isActive } = useModuleStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    fetchActiveModules();
  }, [fetchActiveModules]);

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    navGroups.forEach((g) => {
      const isActive = g.items.some((item) => location.pathname === item.href || location.pathname.startsWith(item.href + '/'));
      initial[g.label] = isActive;
    });
    return initial;
  });

  const getRoleName = () => {
    if (!user?.role) return '';
    if (typeof user.role === 'string') return user.role;
    return (user.role as any)?.name ?? '';
  };

  const isAdmin = getRoleName() === 'admin' || getRoleName() === 'gerente';

  const toggleGroup = (label: string) => {
    setOpenGroups((prev) => ({ ...prev, [label]: !prev[label] }));
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleChangeEvent = () => {
    navigate('/select-event');
  };

  return (
    <div className="flex h-screen bg-stone-100 dark:bg-neutral-950">
      {/* Mobile sidebar overlay */}
      <div
        className={clsx(
          'fixed inset-0 z-50 bg-black/50 lg:hidden',
          sidebarOpen ? 'block' : 'hidden'
        )}
        onClick={() => setSidebarOpen(false)}
      />

      {/* Sidebar */}
      <aside
        className={clsx(
          'fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-neutral-950 border-r border-stone-200 dark:border-neutral-800 transition-transform lg:translate-x-0 lg:static lg:z-auto',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-full flex-col">
          {/* Logo */}
          <div className="flex h-16 items-center justify-between border-b border-stone-200 dark:border-neutral-800 px-4">
            <h1 className="text-2xl font-bold text-cubo-orange">Cubo</h1>
            <button
              className="lg:hidden text-stone-500 dark:text-neutral-400"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto px-3 py-4">
            <ul className="space-y-1">
              {/* Dashboard */}
              <li>
                <NavLink
                  to="/"
                  className={({ isActive }) =>
                    clsx(
                      'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-cubo-orange/10 text-cubo-orange'
                        : 'text-stone-600 dark:text-neutral-400 hover:bg-stone-100 dark:hover:bg-neutral-800 hover:text-stone-900 dark:hover:text-neutral-100'
                    )
                  }
                  onClick={() => setSidebarOpen(false)}
                >
                  <LayoutDashboard className="h-5 w-5" />
                  Dashboard
                </NavLink>
              </li>

              {/* Groups */}
              {navGroups.map((group) => {
                const visibleItems = group.items.filter(item => !item.moduleCode || isActive(item.moduleCode));
                if (visibleItems.length === 0) return null;

                const isOpen = openGroups[group.label];
                const isGroupActive = visibleItems.some(
                  (item) => location.pathname === item.href || location.pathname.startsWith(item.href + '/')
                );

                return (
                  <li key={group.label}>
                    <button
                      onClick={() => toggleGroup(group.label)}
                      className={clsx(
                        'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                        isGroupActive
                          ? 'text-cubo-orange'
                          : 'text-stone-500 dark:text-neutral-500 hover:text-stone-700 dark:hover:text-neutral-300'
                      )}
                    >
                      {isOpen ? (
                        <ChevronDown className="h-4 w-4 shrink-0" />
                      ) : (
                        <ChevronRight className="h-4 w-4 shrink-0" />
                      )}
                      {group.label}
                    </button>
                    {isOpen && (
                      <ul className="ml-4 mt-1 space-y-0.5 border-l border-stone-200 dark:border-neutral-800 pl-3">
                        {visibleItems.map((item) => (
                          <li key={item.name}>
                            <NavLink
                              to={item.href}
                              className={({ isActive }) =>
                                clsx(
                                  'flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm transition-colors',
                                  isActive
                                    ? 'bg-cubo-orange/10 text-cubo-orange font-medium'
                                    : 'text-stone-600 dark:text-neutral-400 hover:bg-stone-100 dark:hover:bg-neutral-800 hover:text-stone-900 dark:hover:text-neutral-100'
                                )
                              }
                              onClick={() => setSidebarOpen(false)}
                            >
                              <item.icon className="h-4 w-4" />
                              {item.name}
                            </NavLink>
                          </li>
                        ))}
                        {isAdmin && group.label === 'Gestión' && isActive('tasks') && (
                          <li>
                            <NavLink
                              to="/tasks/manage"
                              className={({ isActive }) =>
                                clsx(
                                  'flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm transition-colors',
                                  isActive
                                    ? 'bg-cubo-orange/10 text-cubo-orange font-medium'
                                    : 'text-stone-600 dark:text-neutral-400 hover:bg-stone-100 dark:hover:bg-neutral-800 hover:text-stone-900 dark:hover:text-neutral-100'
                                )
                              }
                              onClick={() => setSidebarOpen(false)}
                            >
                              <ClipboardCheck className="h-4 w-4" />
                              Gestionar Tareas
                            </NavLink>
                          </li>
                        )}
                      </ul>
                    )}
                  </li>
                );
              })}

              {/* Settings & Admin */}
              {isAdmin && (
                <li>
                  <NavLink
                    to="/modules"
                    className={({ isActive }) =>
                      clsx(
                        'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-cubo-orange/10 text-cubo-orange'
                          : 'text-stone-600 dark:text-neutral-400 hover:bg-stone-100 dark:hover:bg-neutral-800 hover:text-stone-900 dark:hover:text-neutral-100'
                      )
                    }
                    onClick={() => setSidebarOpen(false)}
                  >
                    <Settings className="h-5 w-5" />
                    Módulos
                  </NavLink>
                </li>
              )}
              <li>
                <NavLink
                  to="/settings"
                  className={({ isActive }) =>
                    clsx(
                      'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-cubo-orange/10 text-cubo-orange'
                        : 'text-stone-600 dark:text-neutral-400 hover:bg-stone-100 dark:hover:bg-neutral-800 hover:text-stone-900 dark:hover:text-neutral-100'
                    )
                  }
                  onClick={() => setSidebarOpen(false)}
                >
                  <Settings className="h-5 w-5" />
                  Configuración
                </NavLink>
              </li>
            </ul>
          </nav>

          {/* User section */}
          <div className="border-t border-stone-200 dark:border-neutral-800 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-cubo-orange text-white font-medium text-sm">
                {user?.name?.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-stone-900 dark:text-neutral-100 truncate">
                  {user?.name}
                </p>
                <p className="text-xs text-stone-500 dark:text-neutral-400 truncate">
                  {business?.name}
                </p>
              </div>
              <button
                onClick={handleLogout}
                className="rounded-lg p-2 text-stone-400 hover:bg-stone-100 dark:hover:bg-neutral-800 hover:text-stone-600 dark:hover:text-neutral-300"
                title="Cerrar sesión"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top bar */}
        <header className="flex h-16 items-center gap-4 border-b border-stone-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 px-4 lg:px-6">
          <button
            className="lg:hidden text-stone-600 dark:text-neutral-400"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-6 w-6" />
          </button>
          <div className="flex-1" />
          {/* Dark mode toggle */}
          <button
            onClick={toggleTheme}
            className="rounded-lg p-2 text-stone-500 dark:text-neutral-400 hover:bg-stone-100 dark:hover:bg-neutral-800 hover:text-stone-700 dark:hover:text-neutral-200 transition-colors"
            title={isDark ? 'Modo claro' : 'Modo oscuro'}
          >
            {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
          {/* Event indicator */}
          <button
            onClick={handleChangeEvent}
            className={clsx(
              'flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
              selectedEvent
                ? 'bg-cubo-orange/10 text-cubo-orange hover:bg-cubo-orange/20'
                : 'bg-stone-100 dark:bg-neutral-800 text-stone-600 dark:text-neutral-400 hover:bg-stone-200 dark:hover:bg-neutral-700'
            )}
          >
            <Calendar className="h-4 w-4" />
            {selectedEvent ? (
              <span className="hidden sm:inline">{selectedEvent.name}</span>
            ) : (
              <span className="hidden sm:inline">Sin evento</span>
            )}
            <ChevronDown className="h-3 w-3" />
          </button>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6 bg-stone-50 dark:bg-neutral-950">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
