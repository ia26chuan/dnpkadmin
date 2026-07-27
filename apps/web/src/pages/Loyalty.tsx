import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { loyaltyApi } from '@/lib/api';
import {
  Settings,
  Award,
  Gift,
  Plus,
  Trash2,
  Pencil,
  Loader2,
  Save,
  Star,
  TrendingUp,
} from 'lucide-react';
import { clsx } from 'clsx';
import toast from 'react-hot-toast';

type Tab = 'config' | 'tiers' | 'rewards' | 'stats';

const TIER_COLORS = [
  '#CD7F32', // Bronce
  '#C0C0C0', // Plata
  '#FFD700', // Oro
  '#E5E4E2', // Platino
];

const TIER_TYPES = ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM'];

export default function Loyalty() {
  const [tab, setTab] = useState<Tab>('config');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900 dark:text-neutral-50">
          Programa de Fidelización
        </h1>
        <p className="text-sm text-stone-500 dark:text-neutral-400">
          Gestiona puntos, niveles VIP y recompensas para tus clientes
        </p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2">
        {([
          { key: 'config', label: 'Configuración', icon: Settings },
          { key: 'tiers', label: 'Niveles VIP', icon: Award },
          { key: 'rewards', label: 'Recompensas', icon: Gift },
          { key: 'stats', label: 'Estadísticas', icon: TrendingUp },
        ] as const).map((item) => (
          <button
            key={item.key}
            onClick={() => setTab(item.key)}
            className={clsx(
              'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors',
              tab === item.key
                ? 'bg-cubo-orange text-white'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200 dark:bg-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-700'
            )}
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'config' && <ConfigTab />}
      {tab === 'tiers' && <TiersTab />}
      {tab === 'rewards' && <RewardsTab />}
      {tab === 'stats' && <StatsTab />}
    </div>
  );
}

function ConfigTab() {
  const queryClient = useQueryClient();
  const [pointsPerDollar, setPointsPerDollar] = useState(1);

  const { data: config, isLoading } = useQuery({
    queryKey: ['loyalty-config'],
    queryFn: loyaltyApi.getConfig,
  });

  const saveMutation = useMutation({
    mutationFn: loyaltyApi.saveConfig,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['loyalty-config'] });
      toast.success('Configuración guardada');
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-32">
        <Loader2 className="h-6 w-6 animate-spin text-cubo-orange" />
      </div>
    );
  }

  return (
    <div className="card space-y-4">
      <h3 className="font-semibold text-stone-900 dark:text-neutral-100">
        Configuración de Puntos
      </h3>
      <p className="text-sm text-stone-500 dark:text-neutral-400">
        Define cuántos puntos gana un cliente por cada dólar gastado
      </p>
      <div className="flex items-center gap-4">
        <div className="flex-1 max-w-xs">
          <label className="label">Puntos por dólar</label>
          <input
            type="number"
            min="0"
            step="0.1"
            value={config?.pointsPerDollar ?? pointsPerDollar}
            onChange={(e) => setPointsPerDollar(parseFloat(e.target.value) || 0)}
            className="input"
          />
        </div>
        <button
          onClick={() => saveMutation.mutate({ pointsPerDollar })}
          disabled={saveMutation.isPending}
          className="btn btn-primary mt-6"
        >
          {saveMutation.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Guardar
        </button>
      </div>
      <p className="text-xs text-stone-400 dark:text-neutral-500">
        Ejemplo: Si configurás 1 punto por dólar y un cliente gasta $1000, acumula 1000 puntos.
        Los niveles VIP pueden multiplicar esta cantidad.
      </p>
    </div>
  );
}

function TiersTab() {
  const queryClient = useQueryClient();
  const [editingTier, setEditingTier] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    type: 'BRONZE' as string,
    minPoints: 0,
    discountPercent: 0,
    pointsMultiplier: 1,
    color: '#CD7F32',
  });

  const { data: tiers, isLoading } = useQuery({
    queryKey: ['loyalty-tiers'],
    queryFn: loyaltyApi.getTiers,
  });

  const createMutation = useMutation({
    mutationFn: loyaltyApi.createTier,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['loyalty-tiers'] });
      toast.success('Nivel creado');
      setShowForm(false);
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => loyaltyApi.updateTier(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['loyalty-tiers'] });
      toast.success('Nivel actualizado');
      setEditingTier(null);
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: loyaltyApi.deleteTier,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['loyalty-tiers'] });
      toast.success('Nivel eliminado');
    },
  });

  const resetForm = () => {
    setFormData({
      name: '',
      type: 'BRONZE',
      minPoints: 0,
      discountPercent: 0,
      pointsMultiplier: 1,
      color: '#CD7F32',
    });
  };

  const startEdit = (tier: any) => {
    setEditingTier(tier.id);
    setFormData({
      name: tier.name,
      type: tier.type,
      minPoints: tier.minPoints,
      discountPercent: tier.discountPercent,
      pointsMultiplier: tier.pointsMultiplier,
      color: tier.color ?? '#CD7F32',
    });
  };

  const handleSubmit = () => {
    if (editingTier) {
      updateMutation.mutate({ id: editingTier, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-32">
        <Loader2 className="h-6 w-6 animate-spin text-cubo-orange" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-stone-900 dark:text-neutral-100">
          Niveles VIP ({tiers?.length ?? 0})
        </h3>
        <button
          onClick={() => {
            setShowForm(true);
            setEditingTier(null);
            resetForm();
          }}
          className="btn btn-primary"
        >
          <Plus className="h-4 w-4" />
          Nuevo Nivel
        </button>
      </div>

      {(showForm || editingTier) && (
        <div className="card space-y-4">
          <h4 className="font-medium text-stone-900 dark:text-neutral-100">
            {editingTier ? 'Editar Nivel' : 'Crear Nivel'}
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Nombre</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="input"
                placeholder="ej: Oro"
              />
            </div>
            <div>
              <label className="label">Tipo</label>
              <select
                value={formData.type}
                onChange={(e) => {
                  const type = e.target.value;
                  const colorIndex = TIER_TYPES.indexOf(type);
                  setFormData({
                    ...formData,
                    type,
                    color: colorIndex >= 0 ? TIER_COLORS[colorIndex] : formData.color,
                  });
                }}
                className="input"
              >
                {TIER_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Puntos mínimos</label>
              <input
                type="number"
                min="0"
                value={formData.minPoints}
                onChange={(e) => setFormData({ ...formData, minPoints: parseInt(e.target.value) || 0 })}
                className="input"
              />
            </div>
            <div>
              <label className="label">Descuento %</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={formData.discountPercent}
                onChange={(e) => setFormData({ ...formData, discountPercent: parseFloat(e.target.value) || 0 })}
                className="input"
              />
            </div>
            <div>
              <label className="label">Multiplicador de puntos</label>
              <input
                type="number"
                min="0.1"
                step="0.1"
                value={formData.pointsMultiplier}
                onChange={(e) => setFormData({ ...formData, pointsMultiplier: parseFloat(e.target.value) || 1 })}
                className="input"
              />
            </div>
            <div>
              <label className="label">Color</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  className="h-10 w-10 rounded cursor-pointer"
                />
                <input
                  type="text"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  className="input flex-1"
                />
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={handleSubmit} className="btn btn-primary" disabled={createMutation.isPending || updateMutation.isPending}>
              <Save className="h-4 w-4" />
              {editingTier ? 'Actualizar' : 'Crear'}
            </button>
            <button
              onClick={() => {
                setShowForm(false);
                setEditingTier(null);
                resetForm();
              }}
              className="btn btn-secondary"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {tiers?.map((tier: any) => (
          <div
            key={tier.id}
            className="card relative overflow-hidden"
            style={{ borderTopColor: tier.color, borderTopWidth: 4 }}
          >
            <div className="flex items-start justify-between">
              <div>
                <h4 className="font-bold text-lg text-stone-900 dark:text-neutral-100">
                  {tier.name}
                </h4>
                <p className="text-xs text-stone-500 dark:text-neutral-400">
                  {tier.type}
                </p>
              </div>
              <div className="flex gap-1">
                <button
                  onClick={() => startEdit(tier)}
                  className="p-1 text-stone-400 hover:text-stone-600 dark:hover:text-neutral-300 rounded"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  onClick={() => {
                    if (confirm('¿Eliminar este nivel?')) {
                      deleteMutation.mutate(tier.id);
                    }
                  }}
                  className="p-1 text-stone-400 hover:text-red-600 rounded"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="mt-4 space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <Star className="h-4 w-4" style={{ color: tier.color }} />
                <span className="text-stone-600 dark:text-neutral-400">
                  {tier.minPoints}+ puntos
                </span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <TrendingUp className="h-4 w-4 text-green-500" />
                <span className="text-stone-600 dark:text-neutral-400">
                  x{tier.pointsMultiplier} puntos
                </span>
              </div>
              {Number(tier.discountPercent) > 0 && (
                <div className="flex items-center gap-2 text-sm">
                  <Gift className="h-4 w-4 text-purple-500" />
                  <span className="text-stone-600 dark:text-neutral-400">
                    {tier.discountPercent}% descuento
                  </span>
                </div>
              )}
              <div className="text-xs text-stone-400 dark:text-neutral-500">
                {tier._count?.clients ?? 0} clientes
              </div>
            </div>
          </div>
        ))}
      </div>

      {tiers?.length === 0 && (
        <div className="text-center py-12">
          <Award className="h-12 w-12 text-stone-300 dark:text-neutral-600 mx-auto mb-4" />
          <p className="text-stone-500 dark:text-neutral-400">
            No hay niveles configurados. Creá el primer nivel VIP.
          </p>
        </div>
      )}
    </div>
  );
}

function RewardsTab() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingReward, setEditingReward] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    pointsCost: 0,
    discountAmount: null as number | null,
    discountPercent: null as number | null,
  });

  const { data: rewards, isLoading } = useQuery({
    queryKey: ['loyalty-rewards'],
    queryFn: loyaltyApi.getRewards,
  });

  const createMutation = useMutation({
    mutationFn: loyaltyApi.createReward,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['loyalty-rewards'] });
      toast.success('Recompensa creada');
      setShowForm(false);
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => loyaltyApi.updateReward(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['loyalty-rewards'] });
      toast.success('Recompensa actualizada');
      setEditingReward(null);
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: loyaltyApi.deleteReward,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['loyalty-rewards'] });
      toast.success('Recompensa eliminada');
    },
  });

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      pointsCost: 0,
      discountAmount: null,
      discountPercent: null,
    });
  };

  const startEdit = (reward: any) => {
    setEditingReward(reward.id);
    setFormData({
      name: reward.name,
      description: reward.description ?? '',
      pointsCost: reward.pointsCost,
      discountAmount: reward.discountAmount ? Number(reward.discountAmount) : null,
      discountPercent: reward.discountPercent ? Number(reward.discountPercent) : null,
    });
  };

  const handleSubmit = () => {
    if (editingReward) {
      updateMutation.mutate({ id: editingReward, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-32">
        <Loader2 className="h-6 w-6 animate-spin text-cubo-orange" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-stone-900 dark:text-neutral-100">
          Recompensas ({rewards?.length ?? 0})
        </h3>
        <button
          onClick={() => {
            setShowForm(true);
            setEditingReward(null);
            resetForm();
          }}
          className="btn btn-primary"
        >
          <Plus className="h-4 w-4" />
          Nueva Recompensa
        </button>
      </div>

      {(showForm || editingReward) && (
        <div className="card space-y-4">
          <h4 className="font-medium text-stone-900 dark:text-neutral-100">
            {editingReward ? 'Editar Recompensa' : 'Crear Recompensa'}
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Nombre</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="input"
                placeholder="ej: Descuento 10%"
              />
            </div>
            <div>
              <label className="label">Costo en puntos</label>
              <input
                type="number"
                min="0"
                value={formData.pointsCost}
                onChange={(e) => setFormData({ ...formData, pointsCost: parseInt(e.target.value) || 0 })}
                className="input"
              />
            </div>
            <div>
              <label className="label">Descuento fijo ($)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={formData.discountAmount ?? ''}
                onChange={(e) => setFormData({ ...formData, discountAmount: e.target.value ? parseFloat(e.target.value) : null })}
                className="input"
                placeholder="Opcional"
              />
            </div>
            <div>
              <label className="label">Descuento porcentaje (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={formData.discountPercent ?? ''}
                onChange={(e) => setFormData({ ...formData, discountPercent: e.target.value ? parseFloat(e.target.value) : null })}
                className="input"
                placeholder="Opcional"
              />
            </div>
            <div className="md:col-span-2">
              <label className="label">Descripción</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="input"
                rows={2}
                placeholder="Describe la recompensa..."
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={handleSubmit} className="btn btn-primary" disabled={createMutation.isPending || updateMutation.isPending}>
              <Save className="h-4 w-4" />
              {editingReward ? 'Actualizar' : 'Crear'}
            </button>
            <button
              onClick={() => {
                setShowForm(false);
                setEditingReward(null);
                resetForm();
              }}
              className="btn btn-secondary"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {rewards?.map((reward: any) => (
          <div key={reward.id} className="card flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 shrink-0">
              <Gift className="h-6 w-6" />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-medium text-stone-900 dark:text-neutral-100">
                {reward.name}
              </h4>
              <p className="text-sm text-stone-500 dark:text-neutral-400">
                {reward.pointsCost} puntos
                {reward.discountAmount && ` - $${reward.discountAmount} off`}
                {reward.discountPercent && ` - ${reward.discountPercent}% off`}
              </p>
              {reward.description && (
                <p className="text-xs text-stone-400 dark:text-neutral-500 mt-1">
                  {reward.description}
                </p>
              )}
            </div>
            <div className="text-sm text-stone-400 dark:text-neutral-500 shrink-0">
              {reward._count?.redemptions ?? 0} canjes
            </div>
            <div className="flex gap-1 shrink-0">
              <button
                onClick={() => startEdit(reward)}
                className="p-1 text-stone-400 hover:text-stone-600 dark:hover:text-neutral-300 rounded"
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                onClick={() => {
                  if (confirm('¿Eliminar esta recompensa?')) {
                    deleteMutation.mutate(reward.id);
                  }
                }}
                className="p-1 text-stone-400 hover:text-red-600 rounded"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {rewards?.length === 0 && (
        <div className="text-center py-12">
          <Gift className="h-12 w-12 text-stone-300 dark:text-neutral-600 mx-auto mb-4" />
          <p className="text-stone-500 dark:text-neutral-400">
            No hay recompensas configuradas. Creá la primera recompensa.
          </p>
        </div>
      )}
    </div>
  );
}

function StatsTab() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['loyalty-stats'],
    queryFn: loyaltyApi.getStats,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-32">
        <Loader2 className="h-6 w-6 animate-spin text-cubo-orange" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card">
          <p className="text-sm text-stone-500 dark:text-neutral-400">Total Clientes</p>
          <p className="text-3xl font-bold text-stone-900 dark:text-neutral-50">
            {stats?.totalClients ?? 0}
          </p>
        </div>
        <div className="card">
          <p className="text-sm text-stone-500 dark:text-neutral-400">Sin Nivel VIP</p>
          <p className="text-3xl font-bold text-stone-900 dark:text-neutral-50">
            {stats?.noTierCount ?? 0}
          </p>
        </div>
        <div className="card">
          <p className="text-sm text-stone-500 dark:text-neutral-400">Niveles Activos</p>
          <p className="text-3xl font-bold text-stone-900 dark:text-neutral-50">
            {stats?.tierStats?.length ?? 0}
          </p>
        </div>
      </div>

      <div className="card space-y-4">
        <h3 className="font-semibold text-stone-900 dark:text-neutral-100">
          Clientes por Nivel
        </h3>
        <div className="space-y-3">
          {stats?.tierStats?.map((ts: any) => (
            <div key={ts.tier.id} className="flex items-center gap-3">
              <div
                className="h-4 w-4 rounded-full shrink-0"
                style={{ backgroundColor: ts.tier.color }}
              />
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-stone-900 dark:text-neutral-100">
                    {ts.tier.name}
                  </span>
                  <span className="text-sm text-stone-500 dark:text-neutral-400">
                    {ts.clientCount} clientes
                  </span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-stone-200 dark:bg-neutral-700">
                  <div
                    className="h-full rounded-full"
                    style={{
                      backgroundColor: ts.tier.color,
                      width: `${stats.totalClients > 0 ? (ts.clientCount / stats.totalClients) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
          {stats?.noTierCount > 0 && (
            <div className="flex items-center gap-3">
              <div className="h-4 w-4 rounded-full bg-stone-300 dark:bg-neutral-600 shrink-0" />
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-stone-900 dark:text-neutral-100">
                    Sin nivel
                  </span>
                  <span className="text-sm text-stone-500 dark:text-neutral-400">
                    {stats.noTierCount} clientes
                  </span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-stone-200 dark:bg-neutral-700">
                  <div
                    className="h-full rounded-full bg-stone-300 dark:bg-neutral-600"
                    style={{
                      width: `${stats.totalClients > 0 ? (stats.noTierCount / stats.totalClients) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="card space-y-4">
        <h3 className="font-semibold text-stone-900 dark:text-neutral-100">
          Últimos Canjes
        </h3>
        {stats?.recentRedemptions?.length > 0 ? (
          <div className="space-y-2">
            {stats.recentRedemptions.map((r: any) => (
              <div key={r.id} className="flex items-center gap-3 p-2 rounded-lg bg-stone-50 dark:bg-neutral-800">
                <Gift className="h-4 w-4 text-purple-500 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-stone-900 dark:text-neutral-100 truncate">
                    {r.client.name} canjeó {r.reward.name}
                  </p>
                  <p className="text-xs text-stone-400 dark:text-neutral-500">
                    {r.pointsUsed} puntos - {new Date(r.createdAt).toLocaleDateString('es-AR')}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-stone-500 dark:text-neutral-400 text-sm text-center py-4">
            Sin canjes recientes
          </p>
        )}
      </div>
    </div>
  );
}
