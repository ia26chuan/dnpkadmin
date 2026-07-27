import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { stockApi, uploadApi } from '@/lib/api';
import {
  Package,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Upload,
  FileText,
  ArrowUpDown,
  CheckCircle,
  Camera,
  ChevronUp,
  ChevronDown,
  Power,
  PowerOff,
  Edit,
  X,
} from 'lucide-react';
import StatCard from '@/components/ui/StatCard';
import FilterBar from '@/components/ui/FilterBar';
import toast from 'react-hot-toast';
import { clsx } from 'clsx';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

type Tab = 'inventory' | 'movements' | 'invoices';

export default function Stock() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = (searchParams.get('tab') || 'inventory') as Tab;
  const setActiveTab = (tab: Tab) => setSearchParams({ tab });
  const [search, setSearch] = useState('');
  const [lowStockFilter, setLowStockFilter] = useState(false);
  const [movementTypeFilter, setMovementTypeFilter] = useState<string>('');
  const [sortField, setSortField] = useState<string>('createdAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [selectedIngredient, setSelectedIngredient] = useState<any>(null);
  const [adjustType, setAdjustType] = useState<string>('PURCHASE');
  const [adjustQty, setAdjustQty] = useState('');
  const [adjustNotes, setAdjustNotes] = useState('');
  const [adjustUnitCost, setAdjustUnitCost] = useState('');
  const [showEditModal, setShowEditModal] = useState(false);
  const [editIngredient, setEditIngredient] = useState<any>(null);
  const [editName, setEditName] = useState('');
  const [editUnit, setEditUnit] = useState('');
  const [editCost, setEditCost] = useState('');
  const [editLowStock, setEditLowStock] = useState('');
  const [editCategoryId, setEditCategoryId] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  // Fetch ingredients
  const { data: ingredientsData, isLoading } = useQuery({
    queryKey: ['stock', 'ingredients', search, lowStockFilter],
    queryFn: () => stockApi.getIngredients({ search, lowStock: lowStockFilter }),
  });

  // Fetch stock metrics
  const { data: metricsData } = useQuery({
    queryKey: ['stock', 'metrics'],
    queryFn: () => stockApi.getMetrics(),
  });

  // Fetch movements
  const { data: movementsData } = useQuery({
    queryKey: ['stock', 'movements', movementTypeFilter],
    queryFn: () => stockApi.getMovements(movementTypeFilter ? { type: movementTypeFilter } : undefined),
    enabled: activeTab === 'movements',
  });

  // Fetch invoices
  const { data: invoicesData } = useQuery({
    queryKey: ['stock', 'invoices'],
    queryFn: () => stockApi.getInvoices(),
    enabled: activeTab === 'invoices',
  });

  // Adjust ingredient stock mutation
  const adjustMutation = useMutation({
    mutationFn: (data: any) => stockApi.updateIngredientStock(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock'] });
      toast.success('Stock actualizado');
      setShowAdjustModal(false);
      setSelectedIngredient(null);
      setAdjustQty('');
      setAdjustNotes('');
      setAdjustUnitCost('');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Error al actualizar stock');
    },
  });

  // Toggle ingredient active mutation
  const toggleIngredientMutation = useMutation({
    mutationFn: (id: string) => stockApi.toggleIngredientActive(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success('Estado del ingrediente actualizado');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Error al cambiar estado');
    },
  });

  // Update ingredient mutation
  const updateIngredientMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => stockApi.updateIngredient(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock'] });
      toast.success('Ingrediente actualizado');
      closeEditModal();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Error al actualizar ingrediente');
    },
  });

  const handleAdjust = () => {
    if (!selectedIngredient || !adjustQty) return;
    adjustMutation.mutate({
      ingredientId: selectedIngredient.id,
      quantity: parseFloat(adjustQty),
      type: adjustType,
      notes: adjustNotes,
      unitCost: adjustUnitCost ? parseFloat(adjustUnitCost) : undefined,
    });
  };

  const openEditModal = (ing: any) => {
    setEditIngredient(ing);
    setEditName(ing.name);
    setEditUnit(ing.unit);
    setEditCost(String(ing.costPerUnit || ''));
    setEditLowStock(String(ing.lowStockAlert || ''));
    setEditCategoryId(ing.categoryId || '');
    setImageFile(null);
    setImagePreview(ing.imageUrl || null);
    setShowEditModal(true);
  };

  const closeEditModal = () => {
    setShowEditModal(false);
    setEditIngredient(null);
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleEditImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('La imagen no puede superar 5MB');
      return;
    }
    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleRemoveEditImage = () => {
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSaveEdit = async () => {
    if (!editIngredient || !editName || !editUnit) return;
    let imageUrl = editIngredient.imageUrl;
    if (imageFile) {
      const uploadRes = await uploadApi.uploadFile(imageFile);
      imageUrl = uploadRes.url;
    } else if (imagePreview === null) {
      imageUrl = null;
    }
    updateIngredientMutation.mutate({
      id: editIngredient.id,
      data: {
        name: editName,
        unit: editUnit,
        costPerUnit: editCost ? parseFloat(editCost) : undefined,
        lowStockAlert: editLowStock ? parseFloat(editLowStock) : undefined,
        categoryId: editCategoryId || null,
        imageUrl,
      },
    });
  };

  const metrics = metricsData?.metrics;
  const ingredients = ingredientsData || [];
  const movementsRaw = movementsData?.movements || [];
  const invoices = invoicesData || [];

  const movements = [...movementsRaw].sort((a: any, b: any) => {
    let aVal: any, bVal: any;
    switch (sortField) {
      case 'createdAt': aVal = a.createdAt; bVal = b.createdAt; break;
      case 'type': aVal = a.type; bVal = b.type; break;
      case 'ingredientName': aVal = a.ingredient?.name || a.product?.name || ''; bVal = b.ingredient?.name || b.product?.name || ''; break;
      case 'quantity': aVal = Number(a.quantity); bVal = Number(b.quantity); break;
      case 'unitCost': aVal = Number(a.unitCost || 0); bVal = Number(b.unitCost || 0); break;
      case 'supplier': aVal = a.supplier?.name || ''; bVal = b.supplier?.name || ''; break;
      case 'user': aVal = a.user?.name || ''; bVal = b.user?.name || ''; break;
      default: aVal = a.createdAt; bVal = b.createdAt;
    }
    if (typeof aVal === 'string') return sortDir === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
    return sortDir === 'asc' ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
  });

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const SortIcon = ({ field }: { field: string }) => {
    if (sortField !== field) return <ArrowUpDown className="h-3 w-3 ml-1 opacity-40" />;
    return sortDir === 'asc'
      ? <ChevronUp className="h-3 w-3 ml-1 text-cubo-orange" />
      : <ChevronDown className="h-3 w-3 ml-1 text-cubo-orange" />;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-stone-900 dark:text-neutral-50">Stock e Inventario</h1>
        <div className="flex gap-2">
          <button onClick={() => window.location.href = '/stock/invoices'} className="btn btn-secondary">
            <FileText className="mr-2 h-4 w-4" />
            Facturas
          </button>
          <button onClick={() => window.location.href = '/stock/analytics'} className="btn btn-secondary">
            <TrendingUp className="mr-2 h-4 w-4" />
            Analytics
          </button>
        </div>
      </div>

      {/* Metrics Cards */}
      {metrics && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Ingredientes"
            value={ingredients.length}
            icon={<Package className="h-5 w-5" />}
            color="blue"
          />
          <StatCard
            title="Stock Bajo"
            value={ingredients.filter((i: any) => Number(i.currentStock) <= Number(i.lowStockAlert)).length}
            icon={<AlertTriangle className="h-5 w-5" />}
            color="red"
          />
          <StatCard
            title="Valor Inventario"
            value={`$${ingredients.reduce((sum: number, i: any) => sum + (Number(i.costPerUnit) || 0) * Number(i.currentStock), 0).toFixed(0)}`}
            icon={<TrendingUp className="h-5 w-5" />}
            color="green"
          />
          <StatCard
            title="Compras (30d)"
            value={`$${metrics.totalPurchases?.toFixed(0) || '0'}`}
            icon={<TrendingDown className="h-5 w-5" />}
            color="orange"
          />
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b border-stone-200 dark:border-neutral-800">
        {(['inventory', 'movements', 'invoices'] as Tab[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={clsx(
              'border-b-2 px-4 py-2 text-sm font-medium transition-colors',
              activeTab === tab
                ? 'border-cubo-orange text-cubo-orange'
                : 'border-transparent text-stone-500 dark:text-neutral-400 hover:text-stone-700 dark:hover:text-stone-300'
            )}
          >
            {tab === 'inventory' && 'Inventario'}
            {tab === 'movements' && 'Movimientos'}
            {tab === 'invoices' && 'Facturas'}
          </button>
        ))}
      </div>

      {/* Inventory Tab */}
      {activeTab === 'inventory' && (
        <div className="space-y-4">
          <FilterBar
            search={{
              value: search,
              onChange: setSearch,
              placeholder: 'Buscar ingrediente...',
            }}
          >
            <button
              onClick={() => setLowStockFilter(!lowStockFilter)}
              className={clsx(
                'btn',
                lowStockFilter ? 'btn-primary' : 'btn-secondary'
              )}
            >
              <AlertTriangle className="mr-2 h-4 w-4" />
              Stock Bajo
            </button>
          </FilterBar>

          <div className="overflow-hidden rounded-xl border border-stone-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
            <table className="w-full">
              <thead className="bg-stone-50 dark:bg-neutral-800">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-neutral-400">Ingrediente</th>
                  <th className="px-4 py-3 text-center text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-neutral-400">Foto</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-neutral-400">Unidad</th>
                  <th className="px-4 py-3 text-center text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-neutral-400">Stock Actual</th>
                  <th className="px-4 py-3 text-center text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-neutral-400">Alerta Mín.</th>
                  <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-neutral-400">Costo/Unidad</th>
                  <th className="px-4 py-3 text-center text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-neutral-400">Estado</th>
                  <th className="px-4 py-3 text-center text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-neutral-400">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 dark:divide-neutral-800">
                {isLoading ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center">
                      <div className="h-8 w-8 animate-spin rounded-full border-4 border-cubo-orange border-t-transparent mx-auto" />
                    </td>
                  </tr>
                ) : ingredients.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-stone-500 dark:text-neutral-400">
                      No hay ingredientes registrados
                    </td>
                  </tr>
                ) : (
                  ingredients.map((ing: any) => {
                    const isLow = Number(ing.currentStock) <= Number(ing.lowStockAlert);
                    return (
                      <tr key={ing.id} className={clsx('hover:bg-stone-50 dark:hover:bg-neutral-800/50', isLow && 'bg-red-50/50 dark:bg-red-900/10')}>
                        <td className="px-4 py-3">
                          <div className="font-medium text-stone-900 dark:text-neutral-100">{ing.name}</div>
                          <div className="text-xs text-stone-500 dark:text-neutral-400">{ing.category?.name || 'Sin categoría'}</div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          {ing.imageUrl ? (
                            <img src={ing.imageUrl} alt={ing.name} className="h-10 w-10 rounded-lg object-cover mx-auto" />
                          ) : (
                            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-stone-100 dark:bg-neutral-800 mx-auto">
                              <Package className="h-5 w-5 text-stone-400" />
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-sm text-stone-600 dark:text-neutral-400">{ing.unit}</td>
                        <td className="px-4 py-3 text-center">
                          <span className={clsx('text-lg font-bold', isLow ? 'text-red-600 dark:text-red-400' : 'text-stone-900 dark:text-neutral-100')}>
                            {ing.currentStock}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center text-sm text-stone-500 dark:text-neutral-400">{ing.lowStockAlert}</td>
                        <td className="px-4 py-3 text-right text-sm text-stone-600 dark:text-neutral-400">
                          ${Number(ing.costPerUnit || 0).toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {!ing.isActive ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-red-100 dark:bg-red-900/30 px-2 py-1 text-xs font-medium text-red-700 dark:text-red-400">
                              <PowerOff className="h-3 w-3" />
                              Inactivo
                            </span>
                          ) : isLow ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-red-100 dark:bg-red-900/30 px-2 py-1 text-xs font-medium text-red-700 dark:text-red-400">
                              <AlertTriangle className="h-3 w-3" />
                              Bajo
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-green-100 dark:bg-green-900/30 px-2 py-1 text-xs font-medium text-green-700 dark:text-green-400">
                              OK
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => openEditModal(ing)}
                              className="rounded-lg bg-stone-100 dark:bg-neutral-800 p-1.5 text-stone-500 dark:text-neutral-400 hover:bg-stone-200 dark:hover:bg-neutral-700"
                              title="Editar ingrediente"
                            >
                              <Edit className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => toggleIngredientMutation.mutate(ing.id)}
                              className={clsx(
                                'rounded p-1.5',
                                ing.isActive
                                  ? 'text-green-500 hover:text-red-500'
                                  : 'text-red-500 hover:text-green-500'
                              )}
                              title={ing.isActive ? 'Desactivar' : 'Activar'}
                            >
                              {ing.isActive ? <Power className="h-4 w-4" /> : <PowerOff className="h-4 w-4" />}
                            </button>
                            <button
                              onClick={() => { setSelectedIngredient(ing); setShowAdjustModal(true); }}
                              className="rounded-lg bg-cubo-orange/10 p-1.5 text-cubo-orange hover:bg-cubo-orange/20"
                              title="Ajustar stock"
                            >
                              <ArrowUpDown className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Movements Tab */}
      {activeTab === 'movements' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {[
              { value: '', label: 'Todos' },
              { value: 'PURCHASE', label: 'Compra' },
              { value: 'CONSUMPTION', label: 'Consumo' },
              { value: 'ADJUSTMENT', label: 'Ajuste' },
              { value: 'WASTE', label: 'Merma' },
              { value: 'RETURN', label: 'Devolución' },
            ].map((f) => (
              <button
                key={f.value}
                onClick={() => setMovementTypeFilter(f.value)}
                className={clsx(
                  'rounded-full px-3 py-1 text-xs font-medium transition-colors',
                  movementTypeFilter === f.value
                    ? 'bg-cubo-orange text-white'
                    : 'bg-stone-100 dark:bg-neutral-700 text-stone-600 dark:text-neutral-400 hover:bg-stone-200 dark:hover:bg-[#3a3a40]'
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="overflow-hidden rounded-xl border border-stone-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
            <table className="w-full">
            <thead className="bg-stone-50 dark:bg-neutral-800">
              <tr>
                <th onClick={() => handleSort('createdAt')} className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-neutral-400 cursor-pointer hover:text-stone-700 dark:hover:text-stone-200 select-none">Fecha <SortIcon field="createdAt" /></th>
                <th onClick={() => handleSort('type')} className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-neutral-400 cursor-pointer hover:text-stone-700 dark:hover:text-stone-200 select-none">Tipo <SortIcon field="type" /></th>
                <th onClick={() => handleSort('ingredientName')} className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-neutral-400 cursor-pointer hover:text-stone-700 dark:hover:text-stone-200 select-none">Ingrediente <SortIcon field="ingredientName" /></th>
                <th onClick={() => handleSort('quantity')} className="px-4 py-3 text-center text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-neutral-400 cursor-pointer hover:text-stone-700 dark:hover:text-stone-200 select-none">Cantidad <SortIcon field="quantity" /></th>
                <th onClick={() => handleSort('unitCost')} className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-neutral-400 cursor-pointer hover:text-stone-700 dark:hover:text-stone-200 select-none">Costo Unit. <SortIcon field="unitCost" /></th>
                <th onClick={() => handleSort('supplier')} className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-neutral-400 cursor-pointer hover:text-stone-700 dark:hover:text-stone-200 select-none">Proveedor <SortIcon field="supplier" /></th>
                <th onClick={() => handleSort('user')} className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-neutral-400 cursor-pointer hover:text-stone-700 dark:hover:text-stone-200 select-none">Realizado por <SortIcon field="user" /></th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-neutral-400">Notas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200 dark:divide-neutral-800">
              {movements.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-stone-500 dark:text-neutral-400">
                    No hay movimientos registrados
                  </td>
                </tr>
              ) : (
                movements.map((mov: any) => (
                  <tr key={mov.id} className="hover:bg-stone-50 dark:hover:bg-neutral-800/50">
                    <td className="px-4 py-3 text-sm text-stone-600 dark:text-neutral-400">
                      {format(new Date(mov.createdAt), 'dd/MM/yyyy HH:mm', { locale: es })}
                    </td>
                    <td className="px-4 py-3">
                      <span className={clsx(
                        'inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium',
                        mov.type === 'PURCHASE' && 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400',
                        mov.type === 'CONSUMPTION' && 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400',
                        mov.type === 'ADJUSTMENT' && 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400',
                        mov.type === 'WASTE' && 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400',
                        mov.type === 'RETURN' && 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400',
                      )}>
                        {mov.type === 'PURCHASE' && 'Compra'}
                        {mov.type === 'CONSUMPTION' && 'Consumo'}
                        {mov.type === 'ADJUSTMENT' && 'Ajuste'}
                        {mov.type === 'WASTE' && 'Merma'}
                        {mov.type === 'RETURN' && 'Devolución'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-stone-900 dark:text-neutral-100">{mov.ingredient?.name || mov.product?.name || '-'}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={clsx('font-medium', ['PURCHASE', 'ADJUSTMENT', 'RETURN'].includes(mov.type) ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400')}>
                        {['PURCHASE', 'ADJUSTMENT', 'RETURN'].includes(mov.type) ? '+' : '-'}{mov.quantity}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-sm text-stone-600 dark:text-neutral-400">
                      {mov.unitCost ? `$${Number(mov.unitCost).toFixed(2)}` : '-'}
                    </td>
                    <td className="px-4 py-3 text-sm text-stone-500 dark:text-neutral-400">{mov.supplier?.name || '-'}</td>
                    <td className="px-4 py-3 text-sm text-stone-500 dark:text-neutral-400">{mov.user?.name || '-'}</td>
                    <td className="px-4 py-3 text-sm text-stone-500 dark:text-neutral-400">{mov.notes || '-'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        </div>
      )}

      {/* Invoices Tab */}
      {activeTab === 'invoices' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => window.location.href = '/stock/invoices/new'} className="btn btn-primary">
              <Upload className="mr-2 h-4 w-4" />
              Subir Factura
            </button>
          </div>
          <div className="overflow-hidden rounded-xl border border-stone-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
            <table className="w-full">
              <thead className="bg-stone-50 dark:bg-neutral-800">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-neutral-400">Nro Factura</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-neutral-400">Tipo</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-neutral-400">Proveedor</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-neutral-400">Pedido por</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-neutral-400">Recibido por</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-neutral-400">Fecha</th>
                  <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-neutral-400">Total</th>
                  <th className="px-4 py-3 text-center text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-neutral-400">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 dark:divide-neutral-800">
                {invoices.length === 0 ? (
                  <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-stone-500 dark:text-neutral-400">
                      No hay facturas registradas
                    </td>
                  </tr>
                ) : (
                  invoices.map((inv: any) => (
                    <tr key={inv.id} className="hover:bg-stone-50 dark:hover:bg-neutral-800/50">
                      <td className="px-4 py-3 font-medium text-stone-900 dark:text-neutral-100">{inv.invoiceNumber}</td>
                      <td className="px-4 py-3 text-sm text-stone-600 dark:text-neutral-400">{inv.invoiceType}</td>
                      <td className="px-4 py-3 text-sm text-stone-600 dark:text-neutral-400">{inv.supplier?.name || inv.supplierName}</td>
                      <td className="px-4 py-3 text-sm text-stone-600 dark:text-neutral-400">{inv.requestedBy?.name || '-'}</td>
                      <td className="px-4 py-3 text-sm text-stone-600 dark:text-neutral-400">{inv.user?.name || '-'}</td>
                      <td className="px-4 py-3 text-sm text-stone-600 dark:text-neutral-400">
                        {format(new Date(inv.date), 'dd/MM/yyyy')}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-stone-900 dark:text-neutral-100">${Number(inv.totalAmount).toFixed(2)}</td>
                      <td className="px-4 py-3 text-center">
                        {inv.status === 'PROCESSED' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-green-100 dark:bg-green-900/30 px-2 py-1 text-xs font-medium text-green-700 dark:text-green-400">
                            <CheckCircle className="h-3 w-3" />
                            Procesada
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-yellow-100 dark:bg-yellow-900/30 px-2 py-1 text-xs font-medium text-yellow-700 dark:text-yellow-400">
                            Pendiente
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Adjust Stock Modal */}
      {showAdjustModal && selectedIngredient && (
        <div className="modal-overlay" onClick={() => setShowAdjustModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="p-6">
              <h2 className="mb-4 text-lg font-semibold text-stone-900 dark:text-neutral-50">Ajustar Stock</h2>
              <p className="mb-4 text-sm text-stone-500 dark:text-neutral-400">
                {selectedIngredient.name} ({selectedIngredient.unit}) - Stock actual: <span className="font-bold">{selectedIngredient.currentStock}</span>
              </p>

              <div className="space-y-4">
                <div>
                  <label className="label">Tipo de Movimiento</label>
                  <select
                    value={adjustType}
                    onChange={(e) => setAdjustType(e.target.value)}
                    className="input"
                  >
                    <option value="PURCHASE">Compra (Entrada)</option>
                    <option value="CONSUMPTION">Consumo (Salida)</option>
                    <option value="ADJUSTMENT">Ajuste (Entrada)</option>
                    <option value="WASTE">Merma (Salida)</option>
                    <option value="RETURN">Devolución (Entrada)</option>
                  </select>
                </div>

                <div>
                  <label className="label">Cantidad ({selectedIngredient.unit})</label>
                  <input
                    type="number"
                    value={adjustQty}
                    onChange={(e) => setAdjustQty(e.target.value)}
                    className="input"
                    placeholder="0"
                    min="0"
                    step="0.01"
                  />
                </div>

                <div>
                  <label className="label">Costo Unitario (opcional)</label>
                  <input
                    type="number"
                    value={adjustUnitCost}
                    onChange={(e) => setAdjustUnitCost(e.target.value)}
                    className="input"
                    placeholder="$0.00"
                    min="0"
                    step="0.01"
                  />
                </div>

                <div>
                  <label className="label">Notas (opcional)</label>
                  <input
                    type="text"
                    value={adjustNotes}
                    onChange={(e) => setAdjustNotes(e.target.value)}
                    className="input"
                    placeholder="Ej: Nro factura, motivo..."
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <button onClick={() => setShowAdjustModal(false)} className="btn btn-secondary">
                  Cancelar
                </button>
                <button onClick={handleAdjust} disabled={!adjustQty || adjustMutation.isPending} className="btn btn-primary">
                  {adjustMutation.isPending ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Ingredient Modal */}
      {showEditModal && editIngredient && (
        <div className="modal-overlay" onClick={closeEditModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-stone-900 dark:text-neutral-50">Editar Ingrediente</h2>
                <button onClick={closeEditModal} className="text-stone-400 hover:text-stone-600 dark:hover:text-neutral-300">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-4">
                {/* Image Upload */}
                <div>
                  <label className="label">Foto del Ingrediente</label>
                  <div className="flex items-center gap-4">
                    {imagePreview ? (
                      <div className="relative">
                        <img src={imagePreview} alt="Preview" className="h-16 w-16 rounded-lg object-cover border border-stone-200 dark:border-neutral-700" />
                        <button
                          type="button"
                          onClick={handleRemoveEditImage}
                          className="absolute -top-2 -right-2 rounded-full bg-red-500 p-1 text-white hover:bg-red-600"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ) : (
                      <div
                        onClick={() => fileInputRef.current?.click()}
                        className="flex h-16 w-16 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-stone-300 dark:border-neutral-600 hover:border-cubo-orange transition-colors"
                      >
                        <Camera className="h-5 w-5 text-stone-400" />
                        <span className="mt-1 text-[10px] text-stone-400">Subir</span>
                      </div>
                    )}
                    <div className="flex-1">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        onChange={handleEditImageChange}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="btn btn-secondary text-sm"
                      >
                        <Upload className="mr-2 h-4 w-4" />
                        {imagePreview ? 'Cambiar imagen' : 'Seleccionar imagen'}
                      </button>
                      <p className="mt-1 text-xs text-stone-500 dark:text-neutral-400">JPG, PNG, WebP o GIF. Max 5MB.</p>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="label">Nombre *</label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="input"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Unidad *</label>
                    <select value={editUnit} onChange={(e) => setEditUnit(e.target.value)} className="input">
                      <option value="">Seleccionar...</option>
                      <option value="kg">Kilogramos (kg)</option>
                      <option value="g">Gramos (g)</option>
                      <option value="l">Litros (l)</option>
                      <option value="ml">Mililitros (ml)</option>
                      <option value="unidad">Unidad</option>
                    </select>
                  </div>
                  <div>
                    <label className="label">Costo/Unidad</label>
                    <input
                      type="number"
                      step="0.01"
                      value={editCost}
                      onChange={(e) => setEditCost(e.target.value)}
                      className="input"
                    />
                  </div>
                </div>

                <div>
                  <label className="label">Alerta Stock Bajo</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editLowStock}
                    onChange={(e) => setEditLowStock(e.target.value)}
                    className="input"
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <button onClick={closeEditModal} className="btn btn-secondary">
                  Cancelar
                </button>
                <button
                  onClick={handleSaveEdit}
                  disabled={!editName || !editUnit || updateIngredientMutation.isPending}
                  className="btn btn-primary"
                >
                  {updateIngredientMutation.isPending ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}