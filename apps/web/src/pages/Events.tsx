import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import api from '@/lib/api';
import { clsx } from 'clsx';
import {
  Plus,
  Edit,
  Trash2,
  Calendar,
  X,
  Eye,
  Image as ImageIcon,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import { format } from 'date-fns';
import StatCard from '@/components/ui/StatCard';
import FilterBar from '@/components/ui/FilterBar';

interface Event {
  id: string;
  name: string;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  venue: string;
  capacity: number;
  ticketPrice: number;
  status: 'DRAFT' | 'PUBLISHED' | 'SOLD_OUT' | 'CANCELLED' | 'COMPLETED';
  isPublic: boolean;
  soldCount?: number;
  imageUrl?: string;
}

const statusConfig: Record<string, { label: string; color: string }> = {
  DRAFT: { label: 'Borrador', color: 'bg-stone-100 dark:bg-neutral-800 text-stone-700 dark:text-neutral-300' },
  PUBLISHED: { label: 'Publicado', color: 'bg-green-100 text-green-700' },
  SOLD_OUT: { label: 'Agotado', color: 'bg-yellow-100 text-yellow-700' },
  CANCELLED: { label: 'Cancelado', color: 'bg-red-100 text-red-700' },
  COMPLETED: { label: 'Finalizado', color: 'bg-blue-100 text-blue-700' },
};

export default function Events() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [showModal, setShowModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingEvent, setDeletingEvent] = useState<Event | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  const {
    register,
    handleSubmit,
    reset,
  } = useForm();

  const { data: eventsData, isLoading } = useQuery({
    queryKey: ['events'],
    queryFn: () => api.get('/events'),
  });

  const saveMutation = useMutation({
    mutationFn: (data: any) => {
      const payload = {
        ...data,
        capacity: Number(data.capacity),
        ticketPrice: Number(data.ticketPrice),
        imageUrl: imageUrl || null,
      };
      return editingEvent
        ? api.put(`/events/${editingEvent.id}`, payload)
        : api.post('/events', payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      toast.success(editingEvent ? 'Evento actualizado' : 'Evento creado');
      closeModal();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Error al guardar evento');
    },
  });

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('La imagen no puede superar 5MB');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    try {
      const { data } = await api.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setImageUrl(data.data.url);
      toast.success('Imagen subida');
    } catch (error) {
      toast.error('Error al subir imagen');
    }
  };

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/events/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      toast.success('Evento eliminado');
      setShowDeleteModal(false);
      setDeletingEvent(null);
    },
  });

  const events: Event[] = eventsData?.data?.data || [];

  const filteredEvents = events.filter((event) => {
    const matchesSearch =
      !search ||
      event.name.toLowerCase().includes(search.toLowerCase()) ||
      event.venue.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = !statusFilter || event.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalCapacity = events.reduce((sum, e) => sum + (e.capacity || 0), 0);
  const totalSold = events.reduce((sum, e) => sum + (e.soldCount || 0), 0);
  const publishedCount = events.filter((e) => e.status === 'PUBLISHED').length;

  const openModal = (event?: Event) => {
    setEditingEvent(event || null);
    setImageUrl((event as any)?.imageUrl || '');
    reset(
      event
        ? {
            ...event,
            date: event.date ? format(new Date(event.date), 'yyyy-MM-dd') : '',
            startTime: event.startTime || '',
            endTime: event.endTime || '',
          }
        : {
            name: '',
            description: '',
            date: format(new Date(), 'yyyy-MM-dd'),
            startTime: '19:00',
            endTime: '23:00',
            venue: '',
            capacity: 100,
            ticketPrice: 0,
            status: 'DRAFT',
            isPublic: true,
          }
    );
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingEvent(null);
    setImageUrl('');
    reset();
  };

  const openDeleteModal = (event: Event) => {
    setDeletingEvent(event);
    setShowDeleteModal(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 dark:text-neutral-50">
            <Calendar className="mr-2 inline h-6 w-6" />
            Eventos
          </h1>
          <p className="text-sm text-stone-500 dark:text-neutral-400">
            Gestiona eventos, entradas y productos
          </p>
        </div>
        <button onClick={() => openModal()} className="btn btn-primary">
          <Plus className="mr-2 h-4 w-4" />
          Nuevo Evento
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Eventos Totales"
          value={events.length}
          icon={<Calendar className="h-6 w-6" />}
          color="orange"
        />
        <StatCard
          title="Publicados"
          value={publishedCount}
          icon={<Eye className="h-6 w-6" />}
          color="green"
        />
        <StatCard
          title="Entradas Vendidas"
          value={totalSold}
          subtitle={`de ${totalCapacity} capacidad total`}
          icon={<Calendar className="h-6 w-6" />}
          color="blue"
        />
      </div>

      {/* Filters */}
      <FilterBar
        search={{
          value: search,
          onChange: setSearch,
          placeholder: 'Buscar por nombre o lugar...',
        }}
        filters={[
          {
            label: 'Todos los estados',
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { label: 'Borrador', value: 'DRAFT' },
              { label: 'Publicado', value: 'PUBLISHED' },
              { label: 'Agotado', value: 'SOLD_OUT' },
              { label: 'Cancelado', value: 'CANCELLED' },
              { label: 'Finalizado', value: 'COMPLETED' },
            ],
          },
        ]}
      />

      {/* Events Table */}
      <div className="card overflow-hidden p-0">
        <table className="w-full">
          <thead className="bg-stone-50 dark:bg-neutral-800">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                Flyer
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                Nombre
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                Fecha
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                Horario
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                Lugar
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                Capacidad
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                Precio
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
                <td colSpan={9} className="px-4 py-8 text-center">
                  <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-cubo-orange border-t-transparent" />
                </td>
              </tr>
            ) : filteredEvents.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-stone-500 dark:text-neutral-400">
                  No hay eventos
                </td>
              </tr>
            ) : (
              filteredEvents.map((event) => (
                <tr
                  key={event.id}
                  className="cursor-pointer hover:bg-stone-50 dark:hover:bg-neutral-800/50"
                  onClick={() => navigate(`/events/${event.id}`)}
                >
                  <td className="px-4 py-3">
                    {(event as any).imageUrl ? (
                      <img
                        src={(event as any).imageUrl}
                        alt={event.name}
                        className="h-14 w-14 rounded-lg object-cover border border-stone-200 dark:border-neutral-800"
                      />
                    ) : (
                      <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-stone-100 dark:bg-neutral-800 border border-dashed border-stone-300 dark:border-neutral-700">
                        <ImageIcon className="h-5 w-5 text-stone-400" />
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-stone-900 dark:text-neutral-50">{event.name}</p>
                    <p className="text-xs text-stone-500 dark:text-neutral-400 line-clamp-1">
                      {event.description}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-sm">
                    {event.date
                      ? format(new Date(event.date), 'dd/MM/yyyy')
                      : '-'}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    {event.startTime} - {event.endTime}
                  </td>
                  <td className="px-4 py-3 text-sm">{event.venue}</td>
                  <td className="px-4 py-3 text-sm">
                    <span className="font-medium">{event.soldCount || 0}</span>
                    <span className="text-stone-500 dark:text-neutral-400"> / {event.capacity}</span>
                  </td>
                  <td className="px-4 py-3 text-sm font-medium">
                    ${event.ticketPrice.toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={clsx(
                        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
                        statusConfig[event.status]?.color
                      )}
                    >
                      {statusConfig[event.status]?.label}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div
                      className="flex items-center justify-end gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => openModal(event)}
                        className="rounded p-1 text-stone-400 hover:text-blue-500"
                      >
                        <Edit className="h-5 w-5" />
                      </button>
                      <button
                        onClick={() => openDeleteModal(event)}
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

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="mx-4 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white dark:bg-neutral-900 p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold">
                {editingEvent ? 'Editar Evento' : 'Nuevo Evento'}
              </h2>
              <button onClick={closeModal} className="text-stone-400 hover:text-stone-600 dark:text-neutral-400">
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit((data: any) => saveMutation.mutate(data))} className="space-y-4">
              <div>
                <label className="label">Nombre del Evento *</label>
                <input
                  {...register('name', { required: true })}
                  className="input"
                  placeholder="Ej: Noche de Jazz"
                />
              </div>

              <div>
                <label className="label">Descripción</label>
                <textarea
                  {...register('description')}
                  className="input"
                  rows={3}
                  placeholder="Describe el evento..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Fecha *</label>
                  <input
                    type="date"
                    {...register('date', { required: true })}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Lugar *</label>
                  <input
                    {...register('venue', { required: true })}
                    className="input"
                    placeholder="Ej: Salón Principal"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Hora Inicio *</label>
                  <input
                    type="time"
                    {...register('startTime', { required: true })}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Hora Fin *</label>
                  <input
                    type="time"
                    {...register('endTime', { required: true })}
                    className="input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Capacidad *</label>
                  <input
                    type="number"
                    {...register('capacity', { required: true, min: 1 })}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Precio de Entrada *</label>
                  <input
                    type="number"
                    step="0.01"
                    {...register('ticketPrice', { required: true, min: 0 })}
                    className="input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Estado</label>
                  <select {...register('status')} className="input">
                    <option value="DRAFT">Borrador</option>
                    <option value="PUBLISHED">Publicado</option>
                    <option value="SOLD_OUT">Agotado</option>
                    <option value="CANCELLED">Cancelado</option>
                    <option value="COMPLETED">Finalizado</option>
                  </select>
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      {...register('isPublic')}
                      className="h-4 w-4 rounded border-stone-300 dark:border-neutral-700 text-cubo-orange focus:ring-cubo-orange"
                    />
                    <span className="text-sm font-medium text-stone-700 dark:text-neutral-300">Público</span>
                  </label>
                </div>
              </div>

              {/* Image Upload */}
              <div>
                <label className="label">Flyer / Imagen del evento</label>
                <div className="flex items-center gap-4">
                  <label className="flex flex-col items-center justify-center w-32 h-32 border-2 border-dashed border-stone-300 dark:border-neutral-700 rounded-xl cursor-pointer hover:border-cubo-orange transition-colors">
                    {imageUrl ? (
                      <img src={imageUrl} alt="Preview" className="w-full h-full object-cover rounded-xl" />
                    ) : (
                      <>
                        <Plus className="h-8 w-8 text-stone-400" />
                        <span className="text-xs text-stone-400 mt-1">Subir imagen</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleImageUpload}
                    />
                  </label>
                  {imageUrl && (
                    <button
                      type="button"
                      onClick={() => setImageUrl('')}
                      className="text-sm text-red-500 hover:underline"
                    >
                      Quitar imagen
                    </button>
                  )}
                </div>
                <p className="mt-1 text-xs text-stone-500 dark:text-neutral-400">JPG, PNG, WebP. Máximo 5MB.</p>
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

      {/* Delete Confirmation Modal */}
      {showDeleteModal && deletingEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="mx-4 w-full max-w-sm rounded-xl bg-white dark:bg-neutral-900 p-6">
            <h2 className="text-xl font-bold text-stone-900 dark:text-neutral-50">Eliminar Evento</h2>
            <p className="mt-2 text-sm text-stone-500 dark:text-neutral-400">
              ¿Estás seguro de que deseas eliminar{' '}
              <span className="font-medium text-stone-900 dark:text-neutral-50">{deletingEvent.name}</span>?
              Esta acción no se puede deshacer.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeletingEvent(null);
                }}
                className="btn btn-secondary"
              >
                Cancelar
              </button>
              <button
                onClick={() => deleteMutation.mutate(deletingEvent.id)}
                disabled={deleteMutation.isPending}
                className="btn bg-red-500 text-white hover:bg-red-600"
              >
                {deleteMutation.isPending ? 'Eliminando...' : 'Eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
