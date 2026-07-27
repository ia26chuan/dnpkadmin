import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { reportsApi, eventsApi } from '@/lib/api';
import {
  TrendingUp,
  TrendingDown,
  Package,
  Receipt,
  Download,
  Calendar,
  Clock,
  Target,
  ArrowLeft,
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
} from 'recharts';
import { format, subDays, startOfMonth, startOfYear } from 'date-fns';
import { useExport } from '@/hooks/useExport';
import SearchableSelect from '@/components/ui/SearchableSelect';
import ChartCard from '@/components/ui/ChartCard';
import StatCard from '@/components/ui/StatCard';
const COLORS = ['#FF6B35', '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

type ReportTab = 'sales' | 'products' | 'expenses' | 'stock';

export default function Reports() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = (searchParams.get('tab') || 'sales') as ReportTab;
  const setActiveTab = (tab: ReportTab) => setSearchParams({ tab });
  const [dateRange, setDateRange] = useState({
    startDate: format(startOfMonth(new Date()), 'yyyy-MM-dd'),
    endDate: format(new Date(), 'yyyy-MM-dd'),
  });
  const [selectedEventId, setSelectedEventId] = useState('');
  const { exportToCSV } = useExport();

  const { data: eventsListData } = useQuery({
    queryKey: ['events', 'list'],
    queryFn: () => eventsApi.list(),
  });
  const eventsList = eventsListData?.data?.data || [];

  const { data: salesData } = useQuery({
    queryKey: ['reports', 'sales', dateRange, selectedEventId],
    queryFn: () => reportsApi.getSales({ ...dateRange, eventId: selectedEventId || undefined }),
    enabled: activeTab === 'sales',
  });

  const { data: productsData } = useQuery({
    queryKey: ['reports', 'products', selectedEventId],
    queryFn: () => reportsApi.getProducts({ eventId: selectedEventId || undefined }),
    enabled: activeTab === 'products',
  });

  const { data: expensesData } = useQuery({
    queryKey: ['reports', 'expenses', dateRange, selectedEventId],
    queryFn: () => reportsApi.getExpenses({ ...dateRange, eventId: selectedEventId || undefined }),
    enabled: activeTab === 'expenses',
  });

  const { data: stockData } = useQuery({
    queryKey: ['reports', 'stock'],
    queryFn: () => reportsApi.getStock(),
    enabled: activeTab === 'stock',
  });

  const sales = salesData?.data?.data;
  const products = productsData?.data?.data || [];
  const expenses = expensesData?.data?.data;
  const stock = stockData?.data?.data;

  const tabs = [
    { id: 'sales', name: 'Ventas', icon: TrendingUp },
    { id: 'products', name: 'Productos', icon: Package },
    { id: 'expenses', name: 'Gastos', icon: Receipt },
    { id: 'stock', name: 'Stock', icon: Package },
  ];

  const handleExportSales = () => {
    if (!sales) return;
    exportToCSV({
      filename: `ventas-${dateRange.startDate}-${dateRange.endDate}`,
      headers: ['Métrica', 'Valor'],
      data: [
        { 'Métrica': 'Ventas Totales', Valor: `$${sales.totalSales.toLocaleString()}` },
        { 'Métrica': 'Total Pedidos', Valor: sales.totalOrders },
        { 'Métrica': 'Ticket Promedio', Valor: `$${sales.averageTicket.toFixed(2)}` },
      ],
    });
  };

  const handleExportProducts = () => {
    exportToCSV({
      filename: 'productos-reporte',
      headers: ['Producto', 'Categoría', 'Precio', 'Costo', 'Vendidos', 'Ingresos', 'Margen %'],
      data: products.map((p: any) => ({
        Producto: p.name,
        Categoría: p.category,
        Precio: p.price,
        Costo: p.cost,
        Vendidos: p.totalSold,
        Ingresos: p.totalRevenue.toFixed(2),
        'Margen %': p.marginPercentage.toFixed(1),
      })),
    });
  };

  const handleExportExpenses = () => {
    if (!expenses) return;
    exportToCSV({
      filename: `gastos-${dateRange.startDate}-${dateRange.endDate}`,
      headers: ['Categoría', 'Total', 'Porcentaje'],
      data: expenses.byCategory?.map((c: any) => ({
        Categoría: c.name,
        Total: c.total.toLocaleString(),
        Porcentaje: ((c.total / expenses.totalExpenses) * 100).toFixed(1) + '%',
      })) || [],
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <button onClick={() => navigate('/')} className="mb-2 flex items-center gap-1 text-sm text-stone-500 dark:text-neutral-400 hover:text-cubo-orange transition-colors">
            <ArrowLeft className="h-4 w-4" />
            Volver al Dashboard
          </button>
          <h1 className="text-2xl font-bold text-stone-900 dark:text-neutral-50">Reportes</h1>
          <p className="text-sm text-stone-500 dark:text-neutral-400">
            Análisis detallado del rendimiento de tu negocio
          </p>
        </div>
        <button
          onClick={() => {
            if (activeTab === 'sales') handleExportSales();
            else if (activeTab === 'products') handleExportProducts();
            else if (activeTab === 'expenses') handleExportExpenses();
          }}
          className="btn btn-secondary"
        >
          <Download className="mr-2 h-4 w-4" />
          Exportar
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as ReportTab)}
            className={`btn ${activeTab === tab.id ? 'btn-primary' : 'btn-secondary'}`}
          >
            <tab.icon className="mr-2 h-4 w-4" />
            {tab.name}
          </button>
        ))}
      </div>

      {/* Date Range */}
      <div className="card">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-stone-400" />
            <span className="text-sm font-medium text-stone-700 dark:text-neutral-300">Período:</span>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() =>
                setDateRange({
                  startDate: format(new Date(), 'yyyy-MM-dd'),
                  endDate: format(new Date(), 'yyyy-MM-dd'),
                })
              }
              className="rounded-lg bg-stone-100 dark:bg-neutral-800 px-3 py-1.5 text-sm hover:bg-stone-200 dark:bg-neutral-700"
            >
              Hoy
            </button>
            <button
              onClick={() =>
                setDateRange({
                  startDate: format(subDays(new Date(), 7), 'yyyy-MM-dd'),
                  endDate: format(new Date(), 'yyyy-MM-dd'),
                })
              }
              className="rounded-lg bg-stone-100 dark:bg-neutral-800 px-3 py-1.5 text-sm hover:bg-stone-200 dark:bg-neutral-700"
            >
              Última Semana
            </button>
            <button
              onClick={() =>
                setDateRange({
                  startDate: format(startOfMonth(new Date()), 'yyyy-MM-dd'),
                  endDate: format(new Date(), 'yyyy-MM-dd'),
                })
              }
              className="rounded-lg bg-stone-100 dark:bg-neutral-800 px-3 py-1.5 text-sm hover:bg-stone-200 dark:bg-neutral-700"
            >
              Este Mes
            </button>
            <button
              onClick={() =>
                setDateRange({
                  startDate: format(startOfYear(new Date()), 'yyyy-MM-dd'),
                  endDate: format(new Date(), 'yyyy-MM-dd'),
                })
              }
              className="rounded-lg bg-stone-100 dark:bg-neutral-800 px-3 py-1.5 text-sm hover:bg-stone-200 dark:bg-neutral-700"
            >
              Este Año
            </button>
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <input
              type="date"
              value={dateRange.startDate}
              onChange={(e) =>
                setDateRange({ ...dateRange, startDate: e.target.value })
              }
              className="input text-sm"
            />
            <span className="text-stone-500 dark:text-neutral-400">a</span>
            <input
              type="date"
              value={dateRange.endDate}
              onChange={(e) =>
                setDateRange({ ...dateRange, endDate: e.target.value })
              }
              className="input text-sm"
            />
          </div>
        </div>
      </div>

      {/* Event Filter */}
      <div className="card">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-stone-400" />
            <span className="text-sm font-medium text-stone-700 dark:text-neutral-300">Evento:</span>
          </div>
          <SearchableSelect
            options={[{ value: '', label: 'Todos los eventos' }, ...eventsList.map((event: any) => ({ value: event.id, label: `${event.name} - ${format(new Date(event.date), 'dd/MM/yyyy')}` }))]}
            value={selectedEventId}
            onChange={setSelectedEventId}
            className="text-sm"
          />
          {selectedEventId && (
            <button
              onClick={() => setSelectedEventId('')}
              className="text-sm text-cubo-orange hover:underline"
            >
              Limpiar filtro
            </button>
          )}
        </div>
      </div>

      {/* Sales Report */}
      {activeTab === 'sales' && (
        <div className="space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="Ventas Totales"
              value={`$${sales?.totalSales?.toLocaleString() || '0'}`}
              icon={<TrendingUp className="h-6 w-6" />}
              color="green"
              trend={{ value: 12.5, isPositive: true }}
            />
            <StatCard
              title="Total Pedidos"
              value={sales?.totalOrders || 0}
              icon={<Package className="h-6 w-6" />}
              color="blue"
              trend={{ value: 8.3, isPositive: true }}
            />
            <StatCard
              title="Ticket Promedio"
              value={`$${sales?.averageTicket?.toFixed(0) || '0'}`}
              icon={<Target className="h-6 w-6" />}
              color="purple"
              trend={{ value: 5.2, isPositive: true }}
            />
            <StatCard
              title="Hora Pico"
              value={`${sales?.salesByHour?.reduce((max: any, h: any) => h.total > max.total ? h : max, { hour: 0, total: 0 })?.hour || 0}:00`}
              icon={<Clock className="h-6 w-6" />}
              color="orange"
            />
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <ChartCard title="Ventas por Hora" height={300}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sales?.salesByHour || []}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="hour" />
                  <YAxis />
                  <Tooltip formatter={(v: number) => [`$${v.toLocaleString()}`, 'Ventas']} />
                  <Bar dataKey="total" fill="#FF6B35" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Medios de Pago" height={300}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={sales?.paymentMethods || []}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={4}
                    dataKey="total"
                    nameKey="name"
                  >
                    {(sales?.paymentMethods || []).map((_: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: number) => [`$${v.toLocaleString()}`, 'Total']} />
                  <Legend
                    formatter={(value: string) => {
                      const pm = (sales?.paymentMethods || []).find((p: any) => p.name === value);
                      return `${value}  $${pm?.total?.toLocaleString() || 0}`;
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          {/* Top Products & Users */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="card">
              <h3 className="mb-4 text-lg font-semibold">Top Productos</h3>
              <div className="space-y-3">
                {sales?.topProducts?.map((product: any, index: number) => (
                  <div
                    key={index}
                    className="flex items-center justify-between rounded-lg bg-stone-50 dark:bg-neutral-800 p-3"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-cubo-orange text-white text-sm font-medium">
                        {index + 1}
                      </span>
                      <div>
                        <p className="font-medium">{product.name}</p>
                        <p className="text-xs text-stone-500 dark:text-neutral-400">{product.quantity} uds</p>
                      </div>
                    </div>
                    <p className="font-semibold">${product.total.toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <h3 className="mb-4 text-lg font-semibold">Rendimiento por Usuario</h3>
              <div className="space-y-3">
                {sales?.salesByUser?.map((user: any, index: number) => (
                  <div
                    key={index}
                    className="flex items-center justify-between rounded-lg bg-stone-50 dark:bg-neutral-800 p-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-blue-600 font-medium">
                        {user.name?.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium">{user.name}</p>
                        <p className="text-xs text-stone-500 dark:text-neutral-400">{user.count} pedidos</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">${user.total.toLocaleString()}</p>
                      <p className="text-xs text-stone-500 dark:text-neutral-400">
                        Ticket: ${(user.total / user.count).toFixed(0)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Products Report */}
      {activeTab === 'products' && (
        <div className="space-y-6">
          {/* Product Stats */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <StatCard
              title="Total Productos"
              value={products.length}
              icon={<Package className="h-6 w-6" />}
              color="blue"
            />
            <StatCard
              title="Productos Activos"
              value={products.filter((p: any) => p.totalSold > 0).length}
              icon={<TrendingUp className="h-6 w-6" />}
              color="green"
            />
            <StatCard
              title="Ingresos Totales"
              value={`$${products.reduce((sum: number, p: any) => sum + p.totalRevenue, 0).toLocaleString()}`}
              icon={<TrendingUp className="h-6 w-6" />}
              color="purple"
            />
            <StatCard
              title="Margen Promedio"
              value={`${(products.reduce((sum: number, p: any) => sum + p.marginPercentage, 0) / products.length || 0).toFixed(1)}%`}
              icon={<Target className="h-6 w-6" />}
              color="orange"
            />
          </div>

          {/* Products Table */}
          <div className="card overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-stone-50 dark:bg-neutral-800">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500 dark:text-neutral-400">
                      Producto
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500 dark:text-neutral-400">
                      Categoría
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500 dark:text-neutral-400">
                      Precio
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500 dark:text-neutral-400">
                      Costo
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500 dark:text-neutral-400">
                      Vendidos
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500 dark:text-neutral-400">
                      Ingresos
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500 dark:text-neutral-400">
                      Margen
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500 dark:text-neutral-400">
                      Popularidad
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 dark:divide-neutral-800">
                  {products.map((product: any) => (
                    <tr key={product.id} className="hover:bg-stone-50 dark:hover:bg-neutral-800/50">
                      <td className="px-4 py-3 font-medium text-stone-900 dark:text-neutral-50">
                        {product.name}
                      </td>
                      <td className="px-4 py-3 text-sm text-stone-600 dark:text-neutral-400">
                        {product.category}
                      </td>
                      <td className="px-4 py-3 text-sm">${product.price.toFixed(2)}</td>
                      <td className="px-4 py-3 text-sm text-stone-600 dark:text-neutral-400">
                        ${product.cost.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-sm font-medium">{product.totalSold}</td>
                      <td className="px-4 py-3 text-sm font-medium text-green-600">
                        ${product.totalRevenue.toFixed(2)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2 py-1 text-xs font-medium ${
                            product.marginPercentage > 30
                              ? 'bg-green-100 text-green-800'
                              : product.marginPercentage > 15
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {product.marginPercentage.toFixed(1)}%
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="h-2 w-20 rounded-full bg-stone-200 dark:bg-neutral-700">
                          <div
                            className="h-full rounded-full bg-cubo-orange"
                            style={{
                              width: `${Math.min(
                                100,
                                (product.totalSold / (products[0]?.totalSold || 1)) * 100
                              )}%`,
                            }}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Expenses Report */}
      {activeTab === 'expenses' && (
        <div className="space-y-6">
          <StatCard
            title="Total Gastos"
            value={`$${expenses?.totalExpenses?.toLocaleString() || '0'}`}
            icon={<Receipt className="h-6 w-6" />}
            color="red"
          />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <ChartCard title="Gastos por Categoría" height={300}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expenses?.byCategory || []}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={4}
                    dataKey="total"
                    nameKey="name"
                  >
                    {(expenses?.byCategory || []).map((_: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: number) => [`$${v.toLocaleString()}`, 'Total']} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Gastos por Mes" height={300}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={expenses?.byMonth || []}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip formatter={(v: number) => [`$${v.toLocaleString()}`, 'Total']} />
                  <Bar dataKey="total" fill="#EF4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          {/* Expenses by Category Table */}
          <div className="card">
            <h3 className="mb-4 text-lg font-semibold">Desglose por Categoría</h3>
            <div className="space-y-3">
              {expenses?.byCategory?.map((category: any, index: number) => (
                <div
                  key={index}
                  className="flex items-center justify-between rounded-lg bg-stone-50 dark:bg-neutral-800 p-3"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="h-4 w-4 rounded"
                      style={{ backgroundColor: COLORS[index % COLORS.length] }}
                    />
                    <span className="font-medium">{category.name}</span>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">${category.total.toLocaleString()}</p>
                    <p className="text-xs text-stone-500 dark:text-neutral-400">
                      {((category.total / (expenses?.totalExpenses || 1)) * 100).toFixed(1)}%
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Stock Report */}
      {activeTab === 'stock' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard
              title="Total Productos con Stock"
              value={stock?.totalProducts || 0}
              icon={<Package className="h-6 w-6" />}
              color="blue"
            />
            <StatCard
              title="Stock Bajo"
              value={stock?.lowStock?.length || 0}
              icon={<TrendingUp className="h-6 w-6" />}
              color="orange"
            />
            <StatCard
              title="Sin Stock"
              value={stock?.outOfStock?.length || 0}
              icon={<TrendingDown className="h-6 w-6" />}
              color="red"
            />
          </div>

          {/* Low Stock Alerts */}
          {stock?.lowStock?.length > 0 && (
            <div className="card">
              <h3 className="mb-4 text-lg font-semibold text-mustard-600">
                ⚠️ Alertas de Stock Bajo
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {stock.lowStock.map((item: any) => (
                  <div
                    key={item.id}
                    className="rounded-lg border border-mustard-200 bg-mustard-50 p-3"
                  >
                    <p className="font-medium text-stone-900 dark:text-neutral-50">{item.name}</p>
                    <p className="text-sm text-stone-600 dark:text-neutral-400">{item.category?.name}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-sm">
                        Stock: <span className="font-bold text-mustard-600">{item.stock}</span>
                      </span>
                      <span className="text-xs text-stone-500 dark:text-neutral-400">
                        Mín: {item.lowStockAlert}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Stock Table */}
          <div className="card overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-stone-50 dark:bg-neutral-800">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500 dark:text-neutral-400">
                      Producto
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500 dark:text-neutral-400">
                      Categoría
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500 dark:text-neutral-400">
                      Stock Actual
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500 dark:text-neutral-400">
                      Stock Mínimo
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-stone-500 dark:text-neutral-400">
                      Estado
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 dark:divide-neutral-800">
                  {stock?.products?.map((product: any) => (
                    <tr key={product.id} className="hover:bg-stone-50 dark:hover:bg-neutral-800/50">
                      <td className="px-4 py-3 font-medium text-stone-900 dark:text-neutral-50">
                        {product.name}
                      </td>
                      <td className="px-4 py-3 text-sm text-stone-600 dark:text-neutral-400">
                        {product.category?.name || '-'}
                      </td>
                      <td className="px-4 py-3 text-sm font-medium">
                        {product.stock}
                      </td>
                      <td className="px-4 py-3 text-sm text-stone-600 dark:text-neutral-400">
                        {product.lowStockAlert}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2 py-1 text-xs font-medium ${
                            product.stock === 0
                              ? 'bg-red-100 text-red-800'
                              : product.stock <= product.lowStockAlert
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-green-100 text-green-800'
                          }`}
                        >
                          {product.stock === 0
                            ? 'Sin stock'
                            : product.stock <= product.lowStockAlert
                            ? 'Stock bajo'
                            : 'OK'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
