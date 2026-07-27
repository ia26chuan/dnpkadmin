import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { dashboardApi, reportsApi, eventsApi } from '@/lib/api';
import {
  TrendingUp,
  ShoppingBag,
  DollarSign,
  Users,
  AlertTriangle,
  Clock,
  Calendar,
  BarChart3,
  PieChart as PieChartIcon,
  Download,
  Target,
  Zap,
  Activity,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area,
} from 'recharts';
import { format, startOfWeek, startOfMonth, startOfYear } from 'date-fns';
import { es } from 'date-fns/locale';
import StatCard from '@/components/ui/StatCard';
import ChartCard from '@/components/ui/ChartCard';
import { useExport } from '@/hooks/useExport';
import toast from 'react-hot-toast';

const COLORS = ['#FF6B35', '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

type Period = 'today' | 'week' | 'month' | 'year';

export default function Dashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const period = (searchParams.get('period') || 'today') as Period;
  const setPeriod = (p: Period) => setSearchParams({ period: p });
  const { exportToCSV } = useExport();

  const { data: dashboard, isLoading: dashboardLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => dashboardApi.get(),
  });

  const { data: salesData, isLoading: salesLoading } = useQuery({
    queryKey: ['reports', 'sales', period],
    queryFn: () => {
      const now = new Date();
      let startDate: Date;
      const endDate = new Date();

      switch (period) {
        case 'today':
          startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          break;
        case 'week':
          startDate = startOfWeek(now, { weekStartsOn: 1 });
          break;
        case 'month':
          startDate = startOfMonth(now);
          break;
        case 'year':
          startDate = startOfYear(now);
          break;
      }

      return reportsApi.getSales({
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      });
    },
  });

  const { data: chartData } = useQuery({
    queryKey: ['dashboard', 'chart', period],
    queryFn: () => dashboardApi.getChart(period),
  });

  const { data: eventsData } = useQuery({
    queryKey: ['events', 'dashboard'],
    queryFn: () => eventsApi.list({ status: 'PUBLISHED', limit: 20 }),
  });
  const upcomingEvents = eventsData?.data?.data || [];

  const { data: allEventsMetrics } = useQuery({
    queryKey: ['events', 'metrics', 'dashboard'],
    queryFn: async () => {
      const results = [];
      for (const event of upcomingEvents.slice(0, 10)) {
        try {
          const res = await eventsApi.getMetrics(event.id);
          results.push({ name: event.name, ...res.data.data });
        } catch { /* skip */ }
      }
      return results;
    },
    enabled: upcomingEvents.length > 0,
  });

  const stats = dashboard?.data?.data;
  const sales = salesData?.data?.data;
  const chart = chartData?.data?.data;

  if (dashboardLoading || salesLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-cubo-orange border-t-transparent" />
      </div>
    );
  }

  const periodLabels: Record<Period, string> = {
    today: 'Hoy',
    week: 'Esta Semana',
    month: 'Este Mes',
    year: 'Este Año',
  };

  // Calculate comparison metrics
  const lastWeekSales = stats?.comparison?.lastWeek?.totalSales || 0;
  const todaySales = stats?.today?.totalSales || 0;
  const salesGrowth = lastWeekSales > 0
    ? Number(((todaySales * 7 - lastWeekSales) / lastWeekSales * 100).toFixed(1))
    : 0;

  const handleExportDashboard = () => {
    if (!sales) return;

    const exportData = [
      {
        'Métrica': 'Ventas Totales',
        'Valor': `$${sales.totalSales.toLocaleString()}`,
      },
      {
        'Métrica': 'Total Pedidos',
        'Valor': sales.totalOrders,
      },
      {
        'Métrica': 'Ticket Promedio',
        'Valor': `$${sales.averageTicket.toFixed(2)}`,
      },
      {
        'Métrica': 'Gastos Totales',
        'Valor': `$${(sales.totalSales - (stats?.today?.totalSales || 0)).toLocaleString()}`,
      },
    ];

    exportToCSV({
      filename: `dashboard-${format(new Date(), 'yyyy-MM-dd')}`,
      headers: ['Métrica', 'Valor'],
      data: exportData,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 dark:text-neutral-50">Dashboard</h1>
          <p className="text-sm text-stone-500 dark:text-neutral-400">
            Resumen de tu negocio • {format(new Date(), "EEEE d 'de' MMMM", { locale: es })}
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleExportDashboard} className="btn btn-secondary">
            <Download className="mr-2 h-4 w-4" />
            Exportar
          </button>
          {(['today', 'week', 'month', 'year'] as Period[]).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`btn ${period === p ? 'btn-primary' : 'btn-secondary'}`}
            >
              {periodLabels[p]}
            </button>
          ))}
        </div>
      </div>

      {/* Main Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title={`Ventas ${periodLabels[period]}`}
          value={`$${sales?.totalSales?.toLocaleString() || stats?.today?.totalSales?.toLocaleString() || '0'}`}
          icon={<DollarSign className="h-6 w-6" />}
          color="green"
          trend={
            salesGrowth !== 0
              ? { value: Math.abs(salesGrowth), isPositive: salesGrowth > 0 }
              : undefined
          }
        />

        <StatCard
          title={`Pedidos ${periodLabels[period]}`}
          value={sales?.totalOrders || stats?.today?.totalOrders || 0}
          subtitle={`${stats?.pendingOrders || 0} pendientes`}
          icon={<ShoppingBag className="h-6 w-6" />}
          color="blue"
          trend={{ value: 8.3, isPositive: true }}
        />

        <StatCard
          title="Ticket Promedio"
          value={`$${sales?.averageTicket?.toFixed(0) || stats?.today?.averageTicket?.toFixed(0) || '0'}`}
          subtitle="por cliente"
          icon={<TrendingUp className="h-6 w-6" />}
          color="purple"
          trend={{ value: 5.2, isPositive: true }}
        />

        <StatCard
          title="Mesas Activas"
          value={stats?.activeTables || 0}
          subtitle="ocupadas ahora"
          icon={<Users className="h-6 w-6" />}
          color="orange"
        />
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
        <div className="card">
          <div className="flex items-center justify-between">
            <p className="text-xs text-stone-500 dark:text-neutral-400 uppercase tracking-wide">Ventas Ayer</p>
            <Calendar className="h-4 w-4 text-stone-400 dark:text-neutral-500" />
          </div>
          <p className="mt-1 text-xl font-bold text-stone-900 dark:text-neutral-50">
            ${stats?.comparison?.lastWeek?.totalSales?.toLocaleString() || '0'}
          </p>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <p className="text-xs text-stone-500 dark:text-neutral-400 uppercase tracking-wide">Esta Semana</p>
            <BarChart3 className="h-4 w-4 text-stone-400 dark:text-neutral-500" />
          </div>
          <p className="mt-1 text-xl font-bold text-stone-900 dark:text-neutral-50">
            ${stats?.comparison?.lastWeek?.totalSales?.toLocaleString() || '0'}
          </p>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <p className="text-xs text-stone-500 dark:text-neutral-400 uppercase tracking-wide">Este Mes</p>
            <PieChartIcon className="h-4 w-4 text-stone-400 dark:text-neutral-500" />
          </div>
          <p className="mt-1 text-xl font-bold text-stone-900 dark:text-neutral-50">
            ${stats?.comparison?.lastMonth?.totalSales?.toLocaleString() || '0'}
          </p>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <p className="text-xs text-stone-500 dark:text-neutral-400 uppercase tracking-wide">Hora Pico</p>
            <Zap className="h-4 w-4 text-yellow-400" />
          </div>
          <p className="mt-1 text-xl font-bold text-stone-900 dark:text-neutral-50">
            {stats?.today?.salesByHour?.reduce((max: any, h: any) => h.total > max.total ? h : max, { hour: 0, total: 0 })?.hour || 0}:00
          </p>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <p className="text-xs text-stone-500 dark:text-neutral-400 uppercase tracking-wide">Alertas Stock</p>
            <AlertTriangle className="h-4 w-4 text-red-400" />
          </div>
          <p className="mt-1 text-xl font-bold text-red-600 dark:text-red-400">
            {stats?.lowStockProducts || 0}
          </p>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <p className="text-xs text-stone-500 dark:text-neutral-400 uppercase tracking-wide">Órdenes Activas</p>
            <Activity className="h-4 w-4 text-blue-400" />
          </div>
          <p className="mt-1 text-xl font-bold text-blue-600 dark:text-blue-400">
            {stats?.pendingOrders || 0}
          </p>
        </div>
      </div>

      {/* Upcoming Events */}
      {upcomingEvents.length > 0 && (
        <div className="card">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-semibold">
              <Calendar className="mr-2 inline h-5 w-5 text-cubo-orange" />
              Próximos Eventos
            </h3>
            <a href="/events" className="text-sm text-cubo-orange hover:underline">
              Ver todos →
            </a>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {upcomingEvents.map((event: any) => (
              <a
                key={event.id}
                href={`/events/${event.id}`}
                className="rounded-lg border border-stone-200 dark:border-neutral-800 p-3 transition-colors hover:border-cubo-orange hover:bg-mustard-50 dark:hover:bg-neutral-800/50"
              >
                <p className="font-medium text-stone-900 dark:text-neutral-50 truncate">{event.name}</p>
                <p className="text-xs text-stone-500 dark:text-neutral-400">
                  {format(new Date(event.date), 'dd/MM/yyyy')} • {event.startTime}
                </p>
                <p className="text-xs text-stone-500 dark:text-neutral-400">{event.venue}</p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-xs font-medium text-cubo-orange">
                    ${Number(event.ticketPrice).toLocaleString()}
                  </span>
                    <span className="text-xs text-stone-400 dark:text-neutral-500">
                      {event._count?.tickets || 0}/{event.capacity}
                    </span>
                </div>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Sales Trend Chart */}
        <ChartCard
          title="Tendencia de Ventas"
          subtitle="Evolución de ventas en el tiempo"
          height={320}
          actions={[
            {
              label: 'Exportar',
              onClick: () => {
                toast.success('Exportando datos...');
              },
            },
          ]}
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chart?.data || []}>
              <defs>
                <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#FF6B35" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#FF6B35" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" className="dark:stroke-neutral-800" />
              <XAxis dataKey="label" tick={{ fontSize: 12 }} className="dark:fill-neutral-400" />
              <YAxis tick={{ fontSize: 12 }} className="dark:fill-neutral-400" />
              <Tooltip
                formatter={(value: number) => [`$${value.toLocaleString()}`, 'Ventas']}
                contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', backgroundColor: '#fff' }}
                wrapperStyle={{ outline: 'none' }}
              />
              <Area
                type="monotone"
                dataKey="total"
                stroke="#FF6B35"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorSales)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Payment Methods Chart */}
        <ChartCard
          title="Medios de Pago"
          subtitle="Distribución de pagos por método"
          height={320}
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={stats?.today?.paymentMethods || []}
                cx="50%"
                cy="50%"
                innerRadius={70}
                outerRadius={100}
                paddingAngle={4}
                dataKey="total"
                nameKey="name"
              >
                {(stats?.today?.paymentMethods || []).map((_: any, index: number) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value: number) => [`$${value.toLocaleString()}`, 'Total']}
              />
              <Legend
                formatter={(value: string) => {
                  const pm = (stats?.today?.paymentMethods || []).find((p: any) => p.name === value);
                  return `${value}  $${pm?.total?.toLocaleString() || 0}`;
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Sales by Hour Chart */}
      <ChartCard
        title="Ventas por Hora (Hoy)"
        subtitle="Distribución de ventas a lo largo del día"
        height={280}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={stats?.today?.salesByHour || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" className="dark:stroke-neutral-800" />
              <XAxis dataKey="hour" tick={{ fontSize: 12 }} className="dark:fill-neutral-400" />
              <YAxis tick={{ fontSize: 12 }} className="dark:fill-neutral-400" />
              <Tooltip
                formatter={(value: number) => [`$${value.toLocaleString()}`, 'Ventas']}
                contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', backgroundColor: '#fff' }}
                wrapperStyle={{ outline: 'none' }}
              />
            <Bar
              dataKey="total"
              fill="#FF6B35"
              radius={[4, 4, 0, 0]}
              onClick={(data) => {
                toast(`Hora: ${data.hour}:00 - Ventas: $${data.total.toLocaleString()}`);
              }}
            />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* Top Products & Sales by User */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Top Products */}
        <div className="card">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-stone-900 dark:text-neutral-50">
              Productos Más Vendidos
            </h3>
            <button
              onClick={() => {
                if (stats?.today?.topProducts) {
                  exportToCSV({
                    filename: 'productos-mas-vendidos',
                    headers: ['Producto', 'Cantidad', 'Total'],
                    data: stats.today.topProducts.map((p: any) => ({
                      Producto: p.name,
                      Cantidad: p.quantity,
                      Total: p.total,
                    })),
                  });
                }
              }}
              className="text-sm text-cubo-orange hover:underline"
            >
              Exportar
            </button>
          </div>
          <div className="space-y-3">
            {stats?.today?.topProducts?.length === 0 ? (
              <p className="py-8 text-center text-stone-500 dark:text-neutral-400">
                No hay ventas registradas en este período
              </p>
            ) : (
              stats?.today?.topProducts?.map((product: any, index: number) => (
                <div
                  key={index}
                  className="flex items-center justify-between rounded-lg bg-stone-50 dark:bg-neutral-800  p-3 transition-colors hover:bg-stone-100 dark:bg-neutral-800 dark:hover:bg-white/[0.08]"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-cubo-orange text-white text-sm font-medium">
                      {index + 1}
                    </span>
                    <div>
                      <p className="font-medium text-stone-900 dark:text-neutral-50">{product.name}</p>
                      <p className="text-xs text-stone-500 dark:text-neutral-400">{product.quantity} unidades</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-stone-900 dark:text-neutral-50">
                      ${product.total.toLocaleString()}
                    </p>
                    <div className="mt-1 h-1.5 w-20 rounded-full bg-stone-200 dark:bg-neutral-700">
                      <div
                        className="h-full rounded-full bg-cubo-orange"
                        style={{
                          width: `${(product.quantity / (stats?.today?.topProducts?.[0]?.quantity || 1)) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Sales by User */}
        <div className="card">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-stone-900 dark:text-neutral-50">
              Rendimiento del Equipo
            </h3>
            <button
              onClick={() => {
                if (sales?.salesByUser) {
                  exportToCSV({
                    filename: 'rendimiento-equipo',
                    headers: ['Usuario', 'Pedidos', 'Total', 'Ticket Promedio'],
                    data: sales.salesByUser.map((u: any) => ({
                      Usuario: u.name,
                      Pedidos: u.count,
                      Total: u.total,
                      'Ticket Promedio': (u.total / u.count).toFixed(2),
                    })),
                  });
                }
              }}
              className="text-sm text-cubo-orange hover:underline"
            >
              Exportar
            </button>
          </div>
          <div className="space-y-3">
            {sales?.salesByUser?.length === 0 ? (
              <p className="py-8 text-center text-stone-500 dark:text-neutral-400">
                No hay datos disponibles
              </p>
            ) : (
              sales?.salesByUser?.map((user: any, index: number) => (
                <div
                  key={index}
                  className="flex items-center justify-between rounded-lg bg-stone-50 dark:bg-neutral-800  p-3 transition-colors hover:bg-stone-100 dark:bg-neutral-800 dark:hover:bg-white/[0.08]"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-medium">
                      {user.name?.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-medium text-stone-900 dark:text-neutral-50">{user.name}</p>
                      <p className="text-xs text-stone-500 dark:text-neutral-400">{user.count} pedidos</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-stone-900 dark:text-neutral-50">
                      ${user.total.toLocaleString()}
                    </p>
                    <p className="text-xs text-stone-500 dark:text-neutral-400">
                      Ticket: ${(user.total / user.count).toFixed(0)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Event Metrics Chart */}
      {allEventsMetrics && allEventsMetrics.length > 0 && (
        <div className="card">
          <h3 className="mb-4 text-lg font-semibold text-stone-900 dark:text-neutral-50">
            <Calendar className="mr-2 inline h-5 w-5 text-cubo-orange" />
            Métricas por Evento
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {allEventsMetrics.map((eventMetrics: any, index: number) => (
              <div
                key={index}
                className="rounded-lg border border-stone-200 dark:border-neutral-800 p-4 transition-colors hover:border-cubo-orange"
              >
                <p className="font-medium text-stone-900 dark:text-neutral-50 truncate">{eventMetrics.name}</p>
                <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <p className="text-stone-500 dark:text-neutral-400">Tickets</p>
                    <p className="font-bold text-cubo-orange">{eventMetrics.totalTicketsSold || 0}</p>
                  </div>
                  <div>
                    <p className="text-stone-500 dark:text-neutral-400">Check-ins</p>
                    <p className="font-bold text-green-600 dark:text-green-400">{eventMetrics.ticketsCheckedIn || 0}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-stone-500 dark:text-neutral-400">Ingresos</p>
                    <p className="font-bold text-stone-900 dark:text-neutral-50">${(eventMetrics.totalRevenue || 0).toLocaleString()}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="card">
        <h3 className="mb-4 text-lg font-semibold text-stone-900 dark:text-neutral-50">Acciones Rápidas</h3>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
          <a
            href="/pos"
            className="flex flex-col items-center gap-2 rounded-lg border border-stone-200 dark:border-neutral-800 p-4 transition-all hover:border-cubo-orange hover:bg-mustard-50 dark:hover:bg-neutral-800/50 hover:shadow-md"
          >
            <ShoppingBag className="h-8 w-8 text-cubo-orange" />
            <span className="text-center text-sm font-medium text-stone-700 dark:text-neutral-300">Nuevo Pedido</span>
          </a>
          <a
            href="/tables"
            className="flex flex-col items-center gap-2 rounded-lg border border-stone-200 dark:border-neutral-800 p-4 transition-all hover:border-cubo-orange hover:bg-mustard-50 dark:hover:bg-neutral-800/50 hover:shadow-md"
          >
            <Users className="h-8 w-8 text-cubo-orange" />
            <span className="text-center text-sm font-medium text-stone-700 dark:text-neutral-300">Ver Mesas</span>
          </a>
          <a
            href="/reports"
            className="flex flex-col items-center gap-2 rounded-lg border border-stone-200 dark:border-neutral-800 p-4 transition-all hover:border-cubo-orange hover:bg-mustard-50 dark:hover:bg-neutral-800/50 hover:shadow-md"
          >
            <BarChart3 className="h-8 w-8 text-cubo-orange" />
            <span className="text-center text-sm font-medium text-stone-700 dark:text-neutral-300">Reportes</span>
          </a>
          <a
            href="/analytics"
            className="flex flex-col items-center gap-2 rounded-lg border border-stone-200 dark:border-neutral-800 p-4 transition-all hover:border-cubo-orange hover:bg-mustard-50 dark:hover:bg-neutral-800/50 hover:shadow-md"
          >
            <Target className="h-8 w-8 text-cubo-orange" />
            <span className="text-center text-sm font-medium text-stone-700 dark:text-neutral-300">Analytics</span>
          </a>
          <a
            href="/kitchen"
            className="flex flex-col items-center gap-2 rounded-lg border border-stone-200 dark:border-neutral-800 p-4 transition-all hover:border-cubo-orange hover:bg-mustard-50 dark:hover:bg-neutral-800/50 hover:shadow-md"
          >
            <Clock className="h-8 w-8 text-cubo-orange" />
            <span className="text-center text-sm font-medium text-stone-700 dark:text-neutral-300">Cocina</span>
          </a>
        </div>
      </div>
    </div>
  );
}
