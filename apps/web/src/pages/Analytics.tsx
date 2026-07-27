import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { reportsApi, eventsApi } from '@/lib/api';
import {
  TrendingUp,
  TrendingDown,
  Calendar,
  Download,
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
  AreaChart,
  Area,
} from 'recharts';
import { format, subDays, subMonths, startOfDay, endOfDay } from 'date-fns';
import toast from 'react-hot-toast';
import SearchableSelect from '@/components/ui/SearchableSelect';

const COLORS = ['#FF6B35', '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

type DateRange = {
  start: Date;
  end: Date;
  label: string;
};

const dateRanges: DateRange[] = [
  { start: startOfDay(new Date()), end: endOfDay(new Date()), label: 'Hoy' },
  { start: subDays(new Date(), 7), end: new Date(), label: 'Últimos 7 días' },
  { start: subDays(new Date(), 30), end: new Date(), label: 'Últimos 30 días' },
  { start: subMonths(new Date(), 3), end: new Date(), label: 'Últimos 3 meses' },
  { start: subMonths(new Date(), 6), end: new Date(), label: 'Últimos 6 meses' },
  { start: subMonths(new Date(), 12), end: new Date(), label: 'Último año' },
];

export default function Analytics() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedRange = parseInt(searchParams.get('range') || '1', 10);
  const setSelectedRange = (r: number) => setSearchParams({ range: String(r) });
  const [customStart, setCustomStart] = useState(format(subDays(new Date(), 30), 'yyyy-MM-dd'));
  const [customEnd, setCustomEnd] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [selectedEventId, setSelectedEventId] = useState('');

  const range = dateRanges[selectedRange];

  const { data: eventsListData } = useQuery({
    queryKey: ['events', 'analytics'],
    queryFn: () => eventsApi.list({ limit: 50 }),
  });
  const eventsList = eventsListData?.data?.data || [];

  const { data: salesData } = useQuery({
    queryKey: ['analytics', 'sales', selectedRange, selectedEventId],
    queryFn: () =>
      reportsApi.getSales({
        startDate: range.start.toISOString(),
        endDate: range.end.toISOString(),
        eventId: selectedEventId || undefined,
      }),
  });

  const { data: productsData } = useQuery({
    queryKey: ['analytics', 'products', selectedEventId],
    queryFn: () => reportsApi.getProducts({ eventId: selectedEventId || undefined }),
  });

  const { data: expensesData } = useQuery({
    queryKey: ['analytics', 'expenses', selectedRange, selectedEventId],
    queryFn: () =>
      reportsApi.getExpenses({
        startDate: range.start.toISOString(),
        endDate: range.end.toISOString(),
        eventId: selectedEventId || undefined,
      }),
  });

  const { data: stockData } = useQuery({
    queryKey: ['analytics', 'stock'],
    queryFn: () => reportsApi.getStock(),
  });

  const sales = salesData?.data?.data;
  const products = productsData?.data?.data || [];
  const expenses = expensesData?.data?.data;
  const stock = stockData?.data?.data;

  const handleExport = () => {
    toast.success('Exportando datos...');
    // TODO: Implement actual Excel export
  };

  // Calculate key metrics
  const totalSales = sales?.totalSales || 0;
  const totalOrders = sales?.totalOrders || 0;
  const averageTicket = sales?.averageTicket || 0;
  const totalExpenses = expenses?.totalExpenses || 0;
  const netProfit = totalSales - totalExpenses;
  const profitMargin = totalSales > 0 ? (netProfit / totalSales) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <button onClick={() => navigate('/')} className="mb-2 flex items-center gap-1 text-sm text-stone-500 dark:text-neutral-400 hover:text-cubo-orange transition-colors">
            <ArrowLeft className="h-4 w-4" />
            Volver al Dashboard
          </button>
          <h1 className="text-2xl font-bold text-stone-900 dark:text-neutral-50">Analytics</h1>
          <p className="text-sm text-stone-500 dark:text-neutral-400">
            Análisis completo del rendimiento de tu negocio
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleExport} className="btn btn-secondary">
            <Download className="mr-2 h-4 w-4" />
            Exportar
          </button>
        </div>
      </div>

      {/* Date Range Selector */}
      <div className="card">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-stone-400" />
            <span className="text-sm font-medium text-stone-700 dark:text-neutral-300">Período:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {dateRanges.map((range, index) => (
              <button
                key={index}
                onClick={() => setSelectedRange(index)}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  selectedRange === index
                    ? 'bg-cubo-orange text-white'
                    : 'bg-stone-100 dark:bg-neutral-800 text-stone-700 dark:text-neutral-300 hover:bg-stone-200 dark:bg-neutral-700'
                }`}
              >
                {range.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="input text-sm"
            />
            <span className="text-stone-500 dark:text-neutral-400">a</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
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
            <span className="text-sm font-medium text-stone-700 dark:text-neutral-300">Filtrar por Evento:</span>
          </div>
          <SearchableSelect
            options={[{ value: '', label: 'Todos los eventos (global)' }, ...eventsList.map((event: any) => ({ value: event.id, label: `${event.name} — ${format(new Date(event.date), 'dd/MM/yyyy')}` }))]}
            value={selectedEventId}
            onChange={setSelectedEventId}
            className="text-sm"
          />
          {selectedEventId && (
            <button
              onClick={() => setSelectedEventId('')}
              className="text-sm text-cubo-orange hover:underline"
            >
              ✕ Limpiar
            </button>
          )}
          {selectedEventId && (
            <span className="rounded-full bg-cubo-orange/10 px-3 py-1 text-xs font-medium text-cubo-orange">
              Mostrando: {eventsList.find((e: any) => e.id === selectedEventId)?.name}
            </span>
          )}
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
        <div className="card">
          <p className="text-xs text-stone-500 dark:text-neutral-400 uppercase tracking-wide">Ventas Totales</p>
          <p className="mt-1 text-2xl font-bold text-stone-900 dark:text-neutral-50">
            ${totalSales.toLocaleString()}
          </p>
          <div className="mt-2 flex items-center gap-1 text-xs text-green-600">
            <TrendingUp className="h-3 w-3" />
            <span>+12.5%</span>
          </div>
        </div>

        <div className="card">
          <p className="text-xs text-stone-500 dark:text-neutral-400 uppercase tracking-wide">Total Pedidos</p>
          <p className="mt-1 text-2xl font-bold text-stone-900 dark:text-neutral-50">{totalOrders}</p>
          <div className="mt-2 flex items-center gap-1 text-xs text-green-600">
            <TrendingUp className="h-3 w-3" />
            <span>+8.3%</span>
          </div>
        </div>

        <div className="card">
          <p className="text-xs text-stone-500 dark:text-neutral-400 uppercase tracking-wide">Ticket Promedio</p>
          <p className="mt-1 text-2xl font-bold text-stone-900 dark:text-neutral-50">
            ${averageTicket.toFixed(0)}
          </p>
          <div className="mt-2 flex items-center gap-1 text-xs text-green-600">
            <TrendingUp className="h-3 w-3" />
            <span>+5.2%</span>
          </div>
        </div>

        <div className="card">
          <p className="text-xs text-stone-500 dark:text-neutral-400 uppercase tracking-wide">Gastos</p>
          <p className="mt-1 text-2xl font-bold text-red-600">
            ${totalExpenses.toLocaleString()}
          </p>
          <div className="mt-2 flex items-center gap-1 text-xs text-red-600">
            <TrendingDown className="h-3 w-3" />
            <span>-3.1%</span>
          </div>
        </div>

        <div className="card">
          <p className="text-xs text-stone-500 dark:text-neutral-400 uppercase tracking-wide">Ganancia Neta</p>
          <p className={`mt-1 text-2xl font-bold ${netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            ${netProfit.toLocaleString()}
          </p>
          <div className="mt-2 flex items-center gap-1 text-xs text-stone-500 dark:text-neutral-400">
            <span>Margen: {profitMargin.toFixed(1)}%</span>
          </div>
        </div>

        <div className="card">
          <p className="text-xs text-stone-500 dark:text-neutral-400 uppercase tracking-wide">Stock Bajo</p>
          <p className="mt-1 text-2xl font-bold text-mustard-600">
            {stock?.lowStock?.length || 0}
          </p>
          <div className="mt-2 flex items-center gap-1 text-xs text-stone-500 dark:text-neutral-400">
            <span>productos con alerta</span>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Revenue vs Expenses */}
        <div className="card">
          <h3 className="mb-4 text-lg font-semibold">Ingresos vs Gastos</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sales?.salesByHour || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="hour" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="total"
                  stackId="1"
                  stroke="#10B981"
                  fill="#10B981"
                  fillOpacity={0.6}
                  name="Ventas"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Sales by Payment Method */}
        <div className="card">
          <h3 className="mb-4 text-lg font-semibold">Distribución por Medio de Pago</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={sales?.paymentMethods || []}
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={100}
                  paddingAngle={4}
                  dataKey="total"
                  nameKey="name"
                >
                  {(sales?.paymentMethods || []).map((_: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number) => [`$${value.toLocaleString()}`, 'Total']} />
                <Legend
                  formatter={(value: string) => {
                    const pm = (sales?.paymentMethods || []).find((p: any) => p.name === value);
                    return `${value}  $${pm?.total?.toLocaleString() || 0}`;
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top Products Table */}
      <div className="card">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold">Rendimiento de Productos</h3>
          <button onClick={handleExport} className="btn btn-secondary text-sm">
            <Download className="mr-1 h-4 w-4" />
            Exportar
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-stone-50 dark:bg-neutral-800">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                  Producto
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                  Categoría
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                  Precio
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                  Costo
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                  Vendidos
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                  Ingresos
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                  Margen
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                  Popularidad
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200 dark:divide-neutral-800">
              {products.slice(0, 20).map((product: any) => (
                <tr key={product.id} className="hover:bg-stone-50 dark:hover:bg-neutral-800/50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-stone-900 dark:text-neutral-50">{product.name}</p>
                  </td>
                  <td className="px-4 py-3 text-sm text-stone-600 dark:text-neutral-400">{product.category}</td>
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
                      className={`badge ${
                        product.marginPercentage > 30
                          ? 'badge-success'
                          : product.marginPercentage > 15
                          ? 'badge-warning'
                          : 'badge-danger'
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

      {/* Expenses by Category */}
      <div className="card">
        <h3 className="mb-4 text-lg font-semibold">Gastos por Categoría</h3>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={expenses?.byCategory || []} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis type="number" tick={{ fontSize: 12 }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 12 }} width={100} />
                <Tooltip formatter={(value: number) => [`$${value.toLocaleString()}`, 'Total']} />
                <Bar dataKey="total" fill="#EF4444" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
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

      {/* Stock Alerts */}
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
    </div>
  );
}
