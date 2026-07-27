import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import {
  Plus,
  Edit,
  Trash2,
  Tag,
  X,
  DollarSign,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import { format } from 'date-fns';

interface Coupon {
  id: string;
  code: string;
  description: string;
  type: 'PERCENTAGE' | 'FIXED';
  value: number;
  minPurchase: number;
  maxUses: number;
  usedCount: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
  applicableTo: 'ALL' | 'CATEGORIES' | 'PRODUCTS';
  applicableIds: string[];
}

export default function Coupons() {
  const queryClient = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);

  const {
    register,
    handleSubmit,
    reset,
  } = useForm();

  const { data: couponsData, isLoading } = useQuery({
    queryKey: ['coupons'],
    queryFn: () => api.get('/coupons'),
  });

  const saveMutation = useMutation({
    mutationFn: (data: any) =>
      editingCoupon
        ? api.put(`/coupons/${editingCoupon.id}`, data)
        : api.post('/coupons', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['coupons'] });
      toast.success(editingCoupon ? 'Cupón actualizado' : 'Cupón creado');
      closeModal();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/coupons/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['coupons'] });
      toast.success('Cupón eliminado');
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      api.patch(`/coupons/${id}`, { isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['coupons'] });
    },
  });

  const coupons = couponsData?.data?.data || [];

  const openModal = (coupon?: Coupon) => {
    setEditingCoupon(coupon || null);
    reset(
      coupon || {
        code: '',
        description: '',
        type: 'PERCENTAGE',
        value: 10,
        minPurchase: 0,
        maxUses: 100,
        startDate: format(new Date(), 'yyyy-MM-dd'),
        endDate: format(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
        applicableTo: 'ALL',
      }
    );
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingCoupon(null);
    reset();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 dark:text-neutral-50">
            <Tag className="mr-2 inline h-6 w-6" />
            Cupones de Descuento
          </h1>
          <p className="text-sm text-stone-500 dark:text-neutral-400">
            Crea y gestiona cupones para tus clientes
          </p>
        </div>
        <button onClick={() => openModal()} className="btn btn-primary">
          <Plus className="mr-2 h-4 w-4" />
          Nuevo Cupón
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-green-100 p-3">
              <Tag className="h-6 w-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-stone-500 dark:text-neutral-400">Cupones Activos</p>
              <p className="text-2xl font-bold">
                {coupons.filter((c: Coupon) => c.isActive).length}
              </p>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-blue-100 p-3">
              <Users className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-stone-500 dark:text-neutral-400">Usos Totales</p>
              <p className="text-2xl font-bold">
                {coupons.reduce((sum: number, c: Coupon) => sum + c.usedCount, 0)}
              </p>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-mustard-100 p-3">
              <DollarSign className="h-6 w-6 text-mustard-600" />
            </div>
            <div>
              <p className="text-sm text-stone-500 dark:text-neutral-400">Descuentos Otorgados</p>
              <p className="text-2xl font-bold">
                ${coupons.reduce((sum: number, c: Coupon) => sum + c.usedCount * c.value, 0).toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Coupons Table */}
      <div className="card overflow-hidden p-0">
        <table className="w-full">
          <thead className="bg-stone-50 dark:bg-neutral-800">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                Código
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                Tipo
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                Valor
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                Usos
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                Vigencia
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                Estado
              </th>
              <th className="px-4 py-3 text-right text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-200 dark:divide-neutral-800">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center">
                  <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-cubo-orange border-t-transparent" />
                </td>
              </tr>
            ) : coupons.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-stone-500 dark:text-neutral-400">
                  No hay cupones creados
                </td>
              </tr>
            ) : (
              coupons.map((coupon: Coupon) => (
                <tr key={coupon.id} className="hover:bg-stone-50 dark:hover:bg-neutral-800/50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-cubo-orange/10 px-2 py-1 font-mono font-bold text-cubo-orange">
                        {coupon.code}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-stone-500 dark:text-neutral-400">{coupon.description}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="badge badge-info">
                      {coupon.type === 'PERCENTAGE' ? 'Porcentaje' : 'Fijo'}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium">
                    {coupon.type === 'PERCENTAGE' ? `${coupon.value}%` : `$${coupon.value}`}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    {coupon.usedCount} / {coupon.maxUses || '∞'}
                  </td>
                  <td className="px-4 py-3 text-sm text-stone-600 dark:text-neutral-400">
                    {format(new Date(coupon.startDate), 'dd/MM')} -{' '}
                    {format(new Date(coupon.endDate), 'dd/MM/yyyy')}
                  </td>
                  <td className="px-4 py-3">
                    <label className="relative inline-flex cursor-pointer items-center">
                      <input
                        type="checkbox"
                        className="peer sr-only"
                        checked={coupon.isActive}
                        onChange={(e) =>
                          toggleActiveMutation.mutate({
                            id: coupon.id,
                            isActive: e.target.checked,
                          })
                        }
                      />
                      <div className="peer h-6 w-11 rounded-full bg-stone-200 dark:bg-neutral-700 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-stone-300 dark:border-neutral-700 after:bg-white dark:bg-neutral-900 after:transition-all peer-checked:bg-green-500 peer-checked:after:translate-x-full peer-checked:after:border-white" />
                    </label>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => openModal(coupon)}
                        className="rounded p-1 text-stone-400 hover:text-blue-500"
                      >
                        <Edit className="h-5 w-5" />
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm('¿Eliminar cupón?')) {
                            deleteMutation.mutate(coupon.id);
                          }
                        }}
                        className="rounded p-1 text-stone-400 hover:text-red-500"
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="mx-4 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white dark:bg-neutral-900 p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold">
                {editingCoupon ? 'Editar Cupón' : 'Nuevo Cupón'}
              </h2>
              <button onClick={closeModal} className="text-stone-400 hover:text-stone-600 dark:text-neutral-400">
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit((data) => saveMutation.mutate(data))} className="space-y-4">
              <div>
                <label className="label">Código del Cupón *</label>
                <input
                  {...register('code', { required: true })}
                  className="input font-mono uppercase"
                  placeholder="Ej: DESCUENTO10"
                />
              </div>

              <div>
                <label className="label">Descripción</label>
                <input {...register('description')} className="input" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Tipo de Descuento *</label>
                  <select {...register('type')} className="input">
                    <option value="PERCENTAGE">Porcentaje (%)</option>
                    <option value="FIXED">Monto Fijo ($)</option>
                  </select>
                </div>
                <div>
                  <label className="label">Valor *</label>
                  <input
                    type="number"
                    {...register('value', { required: true, min: 0 })}
                    className="input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Compra Mínima</label>
                  <input
                    type="number"
                    {...register('minPurchase')}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Usos Máximos</label>
                  <input
                    type="number"
                    {...register('maxUses')}
                    className="input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Fecha Inicio</label>
                  <input type="date" {...register('startDate')} className="input" />
                </div>
                <div>
                  <label className="label">Fecha Fin</label>
                  <input type="date" {...register('endDate')} className="input" />
                </div>
              </div>

              <div>
                <label className="label">Aplicar a</label>
                <select {...register('applicableTo')} className="input">
                  <option value="ALL">Todos los productos</option>
                  <option value="CATEGORIES">Categorías específicas</option>
                  <option value="PRODUCTS">Productos específicos</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={closeModal} className="btn btn-secondary">
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saveMutation.isPending}
                  className="btn btn-primary"
                >
                  {saveMutation.isPending ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
