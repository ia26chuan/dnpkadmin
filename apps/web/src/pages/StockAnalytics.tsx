import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { stockApi } from '@/lib/api';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from 'recharts';
import { TrendingUp, Package, AlertTriangle, DollarSign } from 'lucide-react';
import StatCard from '@/components/ui/StatCard';
import ChartCard from '@/components/ui/ChartCard';
import { format } from 'date-fns';

export default function StockAnalytics() {
  const [period, setPeriod] = useState('30');

  const { data, isLoading } = useQuery({
    queryKey: ['stock', 'analytics', period],
    queryFn: () => stockApi.getMetrics({ period }),
  });

  const metrics = data?.metrics;
  const movements = data?.movements || [];

  // Prepare chart data
  const movementsByType = metrics?.movementsByType
    ? Object.entries(metrics.movementsByType).map(([name, value]) => ({
        name: name === 'PURCHASE' ? 'Compra' : name === 'CONSUMPTION' ? 'Consumo' : name === 'ADJUSTMENT' ? 'Ajuste' : name === 'WASTE' ? 'Merma' : name,
        value,
      }))
    : [];

  // Movements over time (last 7 days)
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return format(d, 'dd/MM');
  });

  const movementsOverTime = last7Days.map((date) => {
    const dayMovements = movements.filter((m: any) => {
      const mDate = format(new Date(m.createdAt), 'dd/MM');
      return mDate === date;
    });
    return {
      date,
      entradas: dayMovements.filter((m: any) => ['PURCHASE', 'ADJUSTMENT', 'RETURN'].includes(m.type)).reduce((sum: number, m: any) => sum + Number(m.quantity), 0),
      salidas: dayMovements.filter((m: any) => ['CONSUMPTION', 'WASTE', 'TRANSFER'].includes(m.type)).reduce((sum: number, m: any) => sum + Number(m.quantity), 0),
    };
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-stone-900 dark:text-neutral-50">Analytics de Stock</h1>
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          className="input w-auto"
        >
          <option value="7">Últimos 7 días</option>
          <option value="30">Últimos 30 días</option>
          <option value="90">Últimos 90 días</option>
        </select>
      </div>

      {/* Metrics Cards */}
      {metrics && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Valor Total Inventario"
            value={`$${metrics.totalInventoryValue?.toFixed(0) || 0}`}
            icon={<DollarSign className="h-5 w-5" />}
            color="green"
          />
          <StatCard
            title="Productos con Stock"
            value={metrics.totalProducts}
            icon={<Package className="h-5 w-5" />}
            color="blue"
          />
          <StatCard
            title="Stock Bajo"
            value={metrics.lowStockCount}
            icon={<AlertTriangle className="h-5 w-5" />}
            color="red"
          />
          <StatCard
            title="Total Movimientos"
            value={metrics.totalMovements}
            icon={<TrendingUp className="h-5 w-5" />}
            color="orange"
          />
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Movements by Type */}
        <ChartCard title="Movimientos por Tipo" height={300}>
          {isLoading ? (
            <div className="flex h-full items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-cubo-orange border-t-transparent" />
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={movementsByType}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2e2e33" />
                <XAxis dataKey="name" tick={{ fill: '#a8a29e', fontSize: 12 }} />
                <YAxis tick={{ fill: '#a8a29e', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1c1c21', border: '1px solid #2e2e33', borderRadius: '8px' }}
                  itemStyle={{ color: '#f5f5f4' }}
                />
                <Bar dataKey="value" fill="#C99B1A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Movements Over Time */}
        <ChartCard title="Movimientos en el Tiempo" height={300}>
          {isLoading ? (
            <div className="flex h-full items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-cubo-orange border-t-transparent" />
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={movementsOverTime}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2e2e33" />
                <XAxis dataKey="date" tick={{ fill: '#a8a29e', fontSize: 12 }} />
                <YAxis tick={{ fill: '#a8a29e', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1c1c21', border: '1px solid #2e2e33', borderRadius: '8px' }}
                  itemStyle={{ color: '#f5f5f4' }}
                />
                <Line type="monotone" dataKey="entradas" stroke="#10B981" strokeWidth={2} dot={{ fill: '#10B981' }} name="Entradas" />
                <Line type="monotone" dataKey="salidas" stroke="#EF4444" strokeWidth={2} dot={{ fill: '#EF4444' }} name="Salidas" />
              </LineChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      {/* Low Stock Alert List */}
      {metrics?.lowStockProducts && metrics.lowStockProducts.length > 0 && (
        <div className="card">
          <h2 className="mb-4 text-lg font-semibold text-stone-900 dark:text-neutral-50 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-red-500" />
            Productos con Stock Bajo
          </h2>
          <div className="overflow-hidden rounded-lg border border-stone-200 dark:border-neutral-800">
            <table className="w-full">
              <thead className="bg-stone-50 dark:bg-neutral-800">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-neutral-400">Producto</th>
                  <th className="px-4 py-3 text-center text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-neutral-400">Stock Actual</th>
                  <th className="px-4 py-3 text-center text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-neutral-400">Mínimo</th>
                  <th className="px-4 py-3 text-center text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-neutral-400">Déficit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 dark:divide-neutral-800">
                {metrics.lowStockProducts.map((product: any) => (
                  <tr key={product.id} className="bg-red-50/50 dark:bg-red-900/10">
                    <td className="px-4 py-3 font-medium text-stone-900 dark:text-neutral-100">{product.name}</td>
                    <td className="px-4 py-3 text-center text-red-600 dark:text-red-400 font-bold">{product.stock}</td>
                    <td className="px-4 py-3 text-center text-stone-600 dark:text-neutral-400">{product.lowStockAlert}</td>
                    <td className="px-4 py-3 text-center text-red-600 dark:text-red-400 font-medium">
                      -{product.lowStockAlert - product.stock}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Top Products */}
      {metrics?.topProducts && metrics.topProducts.length > 0 && (
        <div className="card">
          <h2 className="mb-4 text-lg font-semibold text-stone-900 dark:text-neutral-50">Top Productos por Movimiento</h2>
          <div className="space-y-3">
            {metrics.topProducts.map((product: any, index: number) => (
              <div key={index} className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-cubo-orange/10 text-cubo-orange font-bold text-sm">
                  {index + 1}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-stone-900 dark:text-neutral-100">{product.name}</span>
                    <span className="text-sm text-stone-500 dark:text-neutral-400">{product.quantity} unidades</span>
                  </div>
                  <div className="mt-1 h-2 w-full rounded-full bg-stone-200 dark:bg-neutral-700">
                    <div
                      className="h-2 rounded-full bg-cubo-orange"
                      style={{ width: `${(product.quantity / metrics.topProducts[0].quantity) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}