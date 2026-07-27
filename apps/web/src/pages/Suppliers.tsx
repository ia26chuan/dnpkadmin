import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { suppliersApi } from '@/lib/api';
import { Search, Plus, Edit, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';

export default function Suppliers() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<any>(null);

  const {
    register,
    handleSubmit,
    reset,
  } = useForm();

  const { data: suppliersData, isLoading } = useQuery({
    queryKey: ['suppliers', search],
    queryFn: () => suppliersApi.list({ search }),
  });

  const saveMutation = useMutation({
    mutationFn: (data: any) =>
      editingSupplier
        ? suppliersApi.update(editingSupplier.id, data)
        : suppliersApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      toast.success(editingSupplier ? 'Proveedor actualizado' : 'Proveedor creado');
      closeModal();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => suppliersApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      toast.success('Proveedor eliminado');
    },
  });

  const suppliers = suppliersData?.data?.data || [];

  const openModal = (supplier?: any) => {
    setEditingSupplier(supplier || null);
    reset(supplier || { name: '', contactName: '', email: '', phone: '', address: '' });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingSupplier(null);
    reset();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-stone-900 dark:text-neutral-50">Proveedores</h1>
        <button onClick={() => openModal()} className="btn btn-primary">
          <Plus className="mr-2 h-4 w-4" />
          Nuevo Proveedor
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400" />
        <input
          type="text"
          placeholder="Buscar proveedores..."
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
                Proveedor
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                Contacto
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                Gastos
              </th>
              <th className="px-4 py-3 text-right text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-200 dark:divide-neutral-800">
            {isLoading ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center">
                  <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-cubo-orange border-t-transparent" />
                </td>
              </tr>
            ) : suppliers.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-stone-500 dark:text-neutral-400">
                  No se encontraron proveedores
                </td>
              </tr>
            ) : (
              suppliers.map((supplier: any) => (
                <tr key={supplier.id} className="hover:bg-stone-50 dark:hover:bg-neutral-800/50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-stone-900 dark:text-neutral-50">{supplier.name}</p>
                    {supplier.contactName && (
                      <p className="text-sm text-stone-500 dark:text-neutral-400">{supplier.contactName}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm text-stone-600 dark:text-neutral-400">
                    <p>{supplier.email || '-'}</p>
                    <p>{supplier.phone || '-'}</p>
                  </td>
                  <td className="px-4 py-3 text-sm text-stone-600 dark:text-neutral-400">
                    {supplier._count?.expenses || 0} gastos
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => openModal(supplier)}
                        className="rounded p-1 text-stone-400 hover:text-blue-500"
                      >
                        <Edit className="h-5 w-5" />
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm('¿Eliminar proveedor?')) {
                            deleteMutation.mutate(supplier.id);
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
                {editingSupplier ? 'Editar Proveedor' : 'Nuevo Proveedor'}
              </h2>
              <button onClick={closeModal} className="text-stone-400 hover:text-stone-600 dark:text-neutral-400">
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit((data: any) => saveMutation.mutate(data))} className="space-y-4">
              <div>
                <label className="label">Nombre *</label>
                <input {...register('name', { required: true })} className="input" />
              </div>
              <div>
                <label className="label">Contacto</label>
                <input {...register('contactName')} className="input" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Email</label>
                  <input type="email" {...register('email')} className="input" />
                </div>
                <div>
                  <label className="label">Teléfono</label>
                  <input {...register('phone')} className="input" />
                </div>
              </div>
              <div>
                <label className="label">Dirección</label>
                <input {...register('address')} className="input" />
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
