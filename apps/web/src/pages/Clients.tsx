import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { clientsApi } from '@/lib/api';
import { Search, Plus, Edit, Trash2, X, Award } from 'lucide-react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';

export default function Clients() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingClient, setEditingClient] = useState<any>(null);

  const {
    register,
    handleSubmit,
    reset,
  } = useForm();

  const onSubmit = (data: any) => {
    saveMutation.mutate(data);
  };

  const { data: clientsData, isLoading } = useQuery({
    queryKey: ['clients', search],
    queryFn: () => clientsApi.list({ search }),
  });

  const saveMutation = useMutation({
    mutationFn: (data: any) =>
      editingClient
        ? clientsApi.update(editingClient.id, data)
        : clientsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      toast.success(editingClient ? 'Cliente actualizado' : 'Cliente creado');
      closeModal();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => clientsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      toast.success('Cliente eliminado');
    },
  });

  const clients = clientsData?.data?.data || [];

  const openModal = (client?: any) => {
    setEditingClient(client || null);
    reset(client || { name: '', email: '', phone: '', address: '', taxId: '' });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingClient(null);
    reset();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-stone-900 dark:text-neutral-50">Clientes</h1>
        <button onClick={() => openModal()} className="btn btn-primary">
          <Plus className="mr-2 h-4 w-4" />
          Nuevo Cliente
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400" />
        <input
          type="text"
          placeholder="Buscar clientes..."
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
                Cliente
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                Contacto
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                DNI/CUIT
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                Pedidos
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                Nivel VIP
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
            ) : clients.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-stone-500 dark:text-neutral-400">
                  No se encontraron clientes
                </td>
              </tr>
            ) : (
              clients.map((client: any) => (
                <tr key={client.id} className="hover:bg-stone-50 dark:hover:bg-neutral-800/50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-stone-900 dark:text-neutral-50">{client.name}</p>
                  </td>
                  <td className="px-4 py-3 text-sm text-stone-600 dark:text-neutral-400">
                    <p>{client.email || '-'}</p>
                    <p>{client.phone || '-'}</p>
                  </td>
                  <td className="px-4 py-3 text-sm text-stone-600 dark:text-neutral-400">
                    {client.taxId || '-'}
                  </td>
                  <td className="px-4 py-3 text-sm text-stone-600 dark:text-neutral-400">
                    {client._count?.orders || 0}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    {client.loyaltyTier ? (
                      <span
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium"
                        style={{
                          backgroundColor: `${client.loyaltyTier.color}20`,
                          color: client.loyaltyTier.color,
                        }}
                      >
                        <Award className="h-3 w-3" />
                        {client.loyaltyTier.name}
                      </span>
                    ) : (
                      <span className="text-stone-400 dark:text-neutral-500">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => openModal(client)}
                        className="rounded p-1 text-stone-400 hover:text-blue-500"
                      >
                        <Edit className="h-5 w-5" />
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm('¿Eliminar cliente?')) {
                            deleteMutation.mutate(client.id);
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
                {editingClient ? 'Editar Cliente' : 'Nuevo Cliente'}
              </h2>
              <button onClick={closeModal} className="text-stone-400 hover:text-stone-600 dark:text-neutral-400">
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="label">Nombre *</label>
                <input {...register('name', { required: true })} className="input" />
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
              <div>
                <label className="label">DNI/CUIT</label>
                <input {...register('taxId')} className="input" />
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
