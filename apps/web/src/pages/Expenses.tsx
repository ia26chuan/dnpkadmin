import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { expensesApi } from '@/lib/api';
import { Search, Plus, Edit, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import { format } from 'date-fns';
import SearchableSelect from '@/components/ui/SearchableSelect';

export default function Expenses() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState<any>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
  } = useForm();

  const watchedCategoryId = watch('categoryId');

  const { data: expensesData, isLoading } = useQuery({
    queryKey: ['expenses', search],
    queryFn: () => expensesApi.list({ search }),
  });

  const { data: categoriesData } = useQuery({
    queryKey: ['expenseCategories'],
    queryFn: () => expensesApi.getCategories(),
  });

  const saveMutation = useMutation({
    mutationFn: (data: any) =>
      editingExpense
        ? expensesApi.update(editingExpense.id, data)
        : expensesApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      toast.success(editingExpense ? 'Gasto actualizado' : 'Gasto registrado');
      closeModal();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => expensesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      toast.success('Gasto eliminado');
    },
  });

  const expenses = expensesData?.data?.data || [];
  const categories = categoriesData?.data?.data || [];

  const openModal = (expense?: any) => {
    setEditingExpense(expense || null);
    reset(expense || { description: '', amount: 0, categoryId: '', date: new Date().toISOString().split('T')[0] });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingExpense(null);
    reset();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-stone-900 dark:text-neutral-50">Gastos</h1>
        <button onClick={() => openModal()} className="btn btn-primary">
          <Plus className="mr-2 h-4 w-4" />
          Nuevo Gasto
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400" />
        <input
          type="text"
          placeholder="Buscar gastos..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input pl-10"
        />
      </div>

      <div className="card overflow-hidden p-0">
        <table className="w-full">
          <thead className="bg-stone-50 dark:bg-neutral-800">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                Descripción
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                Categoría
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                Fecha
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                Monto
              </th>
              <th className="px-4 py-3 text-right text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-200 dark:divide-neutral-800">
            {isLoading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center">
                  <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-cubo-orange border-t-transparent" />
                </td>
              </tr>
            ) : expenses.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-stone-500 dark:text-neutral-400">
                  No se encontraron gastos
                </td>
              </tr>
            ) : (
              expenses.map((expense: any) => (
                <tr key={expense.id} className="hover:bg-stone-50 dark:hover:bg-neutral-800/50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-stone-900 dark:text-neutral-50">{expense.description}</p>
                    {expense.supplier && (
                      <p className="text-sm text-stone-500 dark:text-neutral-400">{expense.supplier.name}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm text-stone-600 dark:text-neutral-400">
                    {expense.category?.name || '-'}
                  </td>
                  <td className="px-4 py-3 text-sm text-stone-600 dark:text-neutral-400">
                    {format(new Date(expense.date), 'dd/MM/yyyy')}
                  </td>
                  <td className="px-4 py-3 text-sm font-medium text-red-600">
                    -${Number(expense.amount).toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => openModal(expense)}
                        className="rounded p-1 text-stone-400 hover:text-blue-500"
                      >
                        <Edit className="h-5 w-5" />
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm('¿Eliminar gasto?')) {
                            deleteMutation.mutate(expense.id);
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

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="mx-4 w-full max-w-md rounded-xl bg-white dark:bg-neutral-900 p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-stone-900 dark:text-neutral-50">
                {editingExpense ? 'Editar Gasto' : 'Nuevo Gasto'}
              </h2>
              <button onClick={closeModal} className="text-stone-400 hover:text-stone-600 dark:text-neutral-400">
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit((data) => saveMutation.mutate(data))} className="space-y-4">
              <div>
                <label className="label">Descripción *</label>
                <input {...register('description', { required: true })} className="input" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Monto *</label>
                  <input
                    type="number"
                    step="0.01"
                    {...register('amount', { required: true })}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Fecha</label>
                  <input type="date" {...register('date')} className="input" />
                </div>
              </div>
              <div>
                <label className="label">Categoría *</label>
                <SearchableSelect
                  options={[{ value: '', label: 'Seleccionar...' }, ...categories.map((cat: any) => ({ value: cat.id, label: cat.name }))]}
                  value={watchedCategoryId || ''}
                  onChange={(val) => setValue('categoryId', val)}
                />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={closeModal} className="btn btn-secondary">
                  Cancelar
                </button>
                <button type="submit" disabled={saveMutation.isPending} className="btn btn-primary">
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
