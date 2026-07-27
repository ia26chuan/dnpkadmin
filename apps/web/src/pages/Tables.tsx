import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { tablesApi } from '@/lib/api';
import { clsx } from 'clsx';
import { Plus, Users, Edit, Trash2, X, Grid3X3 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';

const statusColors: Record<string, string> = {
  FREE: 'bg-green-100 border-green-300 text-green-700',
  OCCUPIED: 'bg-red-100 border-red-300 text-red-700',
  WAITING_PAYMENT: 'bg-yellow-100 border-yellow-300 text-yellow-700',
  RESERVED: 'bg-blue-100 border-blue-300 text-blue-700',
};

const statusLabels: Record<string, string> = {
  FREE: 'Libre',
  OCCUPIED: 'Ocupada',
  WAITING_PAYMENT: 'Esperando pago',
  RESERVED: 'Reservada',
};

export default function Tables() {
  const queryClient = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editingTable, setEditingTable] = useState<any>(null);

  const {
    register,
    handleSubmit,
    reset,
  } = useForm();

  // Fetch rooms with tables
  const { data: roomsData, isLoading } = useQuery({
    queryKey: ['rooms'],
    queryFn: () => tablesApi.getRooms(),
  });

  // Create/Update table mutation
  const saveMutation = useMutation({
    mutationFn: (data: any) =>
      editingTable
        ? tablesApi.update(editingTable.id, data)
        : tablesApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rooms'] });
      toast.success(editingTable ? 'Mesa actualizada' : 'Mesa creada');
      closeModal();
    },
    onError: () => {
      toast.error('Error al guardar mesa');
    },
  });

  // Delete table mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => tablesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rooms'] });
      toast.success('Mesa eliminada');
    },
  });

  const rooms = roomsData?.data?.data || [];

  const openModal = (table?: any) => {
    setEditingTable(table || null);
    if (table) {
      reset({
        number: table.number,
        name: table.name,
        capacity: table.capacity,
        roomId: table.roomId,
      });
    } else {
      reset({ number: 1, name: '', capacity: 4, roomId: rooms[0]?.id || '' });
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingTable(null);
    reset();
  };

  const onSubmit = (data: any) => {
    saveMutation.mutate(data);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-stone-900 dark:text-neutral-50">Gestión de Mesas</h1>
        <button onClick={() => openModal()} className="btn btn-primary">
          <Plus className="mr-2 h-4 w-4" />
          Nueva Mesa
        </button>
      </div>

      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-cubo-orange border-t-transparent" />
        </div>
      ) : rooms.length === 0 ? (
        <div className="card text-center">
          <Grid3X3 className="mx-auto mb-4 h-12 w-12 text-stone-400" />
          <p className="text-stone-500 dark:text-neutral-400">
            No hay salas configuradas. Creá una sala para empezar.
          </p>
        </div>
      ) : (
        rooms.map((room: any) => (
          <div key={room.id} className="card">
            <h2 className="mb-4 text-lg font-semibold text-stone-900 dark:text-neutral-50">
              {room.name}
            </h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {room.tables.map((table: any) => (
                <div
                  key={table.id}
                  className={clsx(
                    'relative cursor-pointer rounded-xl border-2 p-4 text-center transition-all hover:shadow-md',
                    statusColors[table.status]
                  )}
                >
                  <div className="absolute right-2 top-2 flex gap-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        openModal(table);
                      }}
                      className="rounded p-1 hover:bg-white/50"
                    >
                      <Edit className="h-3 w-3" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (
                          window.confirm('¿Eliminar esta mesa?')
                        ) {
                          deleteMutation.mutate(table.id);
                        }
                      }}
                      className="rounded p-1 hover:bg-white/50"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>

                  <p className="text-2xl font-bold">{table.number}</p>
                  {table.name && (
                    <p className="text-sm">{table.name}</p>
                  )}
                  <div className="mt-2 flex items-center justify-center gap-1 text-sm">
                    <Users className="h-4 w-4" />
                    <span>{table.capacity}</span>
                  </div>
                  <p className="mt-1 text-xs">{statusLabels[table.status]}</p>

                  {table.orders?.length > 0 && (
                    <div className="mt-2 rounded bg-white/50 p-1 text-xs">
                      <p className="font-medium">
                        ${table.orders[0].total.toFixed(0)}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))
      )}

      {/* Table Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="mx-4 w-full max-w-md rounded-xl bg-white dark:bg-neutral-900 p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-stone-900 dark:text-neutral-50">
                {editingTable ? 'Editar Mesa' : 'Nueva Mesa'}
              </h2>
              <button
                onClick={closeModal}
                className="text-stone-400 hover:text-stone-600 dark:text-neutral-400"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="label">Número de Mesa *</label>
                <input
                  type="number"
                  {...register('number', { required: 'Requerido' })}
                  className="input"
                />
              </div>

              <div>
                <label className="label">Nombre (opcional)</label>
                <input {...register('name')} className="input" />
              </div>

              <div>
                <label className="label">Capacidad</label>
                <input
                  type="number"
                  {...register('capacity')}
                  className="input"
                />
              </div>

              <div>
                <label className="label">Sala *</label>
                <select
                  {...register('roomId', { required: 'Requerido' })}
                  className="input"
                >
                  {rooms.map((room: any) => (
                    <option key={room.id} value={room.id}>
                      {room.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  className="btn btn-secondary"
                >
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
