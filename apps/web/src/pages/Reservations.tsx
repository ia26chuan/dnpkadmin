import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { clsx } from 'clsx';
import {
  Plus,
  Edit,
  Calendar,
  Clock,
  Users,
  X,
  Check,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import { format, addDays } from 'date-fns';

interface Reservation {
  id: string;
  clientName: string;
  clientPhone: string;
  date: string;
  time: string;
  partySize: number;
  tableId: string;
  table?: { number: number };
  status: 'PENDING' | 'CONFIRMED' | 'SEATED' | 'COMPLETED' | 'CANCELLED';
  notes: string;
}

const statusConfig: Record<string, { color: string; label: string }> = {
  PENDING: { color: 'bg-yellow-100 text-yellow-800', label: 'Pendiente' },
  CONFIRMED: { color: 'bg-blue-100 text-blue-800', label: 'Confirmada' },
  SEATED: { color: 'bg-green-100 text-green-800', label: 'Sentada' },
  COMPLETED: { color: 'bg-stone-100 dark:bg-neutral-800 text-stone-800 dark:text-neutral-200', label: 'Completada' },
  CANCELLED: { color: 'bg-red-100 text-red-800', label: 'Cancelada' },
};

const timeSlots = [
  '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00',
  '19:00', '19:30', '20:00', '20:30', '21:00', '21:30', '22:00',
];

export default function Reservations() {
  const queryClient = useQueryClient();
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [showModal, setShowModal] = useState(false);
  const [editingReservation, setEditingReservation] = useState<Reservation | null>(null);

  const {
    register,
    handleSubmit,
    reset,
  } = useForm();

  const { data: reservationsData, isLoading } = useQuery({
    queryKey: ['reservations', selectedDate],
    queryFn: () => api.get('/reservations', { params: { date: selectedDate } }),
  });

  const { data: tablesData } = useQuery({
    queryKey: ['tables'],
    queryFn: () => api.get('/tables'),
  });

  const saveMutation = useMutation({
    mutationFn: (data: any) =>
      editingReservation
        ? api.put(`/reservations/${editingReservation.id}`, data)
        : api.post('/reservations', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reservations'] });
      toast.success(editingReservation ? 'Reserva actualizada' : 'Reserva creada');
      closeModal();
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/reservations/${id}`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reservations'] });
      toast.success('Estado actualizado');
    },
  });



  const reservations = reservationsData?.data?.data || [];
  const tables = tablesData?.data?.data || [];

  const openModal = (reservation?: Reservation) => {
    setEditingReservation(reservation || null);
    reset(
      reservation || {
        clientName: '',
        clientPhone: '',
        date: selectedDate,
        time: '20:00',
        partySize: 2,
        tableId: '',
        notes: '',
      }
    );
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingReservation(null);
    reset();
  };

  // Group reservations by time
  const groupedReservations = timeSlots.reduce((acc, time) => {
    acc[time] = reservations.filter((r: Reservation) => r.time === time);
    return acc;
  }, {} as Record<string, Reservation[]>);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 dark:text-neutral-50">
            <Calendar className="mr-2 inline h-6 w-6" />
            Reservas
          </h1>
          <p className="text-sm text-stone-500 dark:text-neutral-400">
            Gestiona las reservas de tu restaurante
          </p>
        </div>
        <button onClick={() => openModal()} className="btn btn-primary">
          <Plus className="mr-2 h-4 w-4" />
          Nueva Reserva
        </button>
      </div>

      {/* Date Selector */}
      <div className="card">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setSelectedDate(format(addDays(new Date(selectedDate), -1), 'yyyy-MM-dd'))}
            className="btn btn-secondary"
          >
            ← Anterior
          </button>
          <div className="flex-1 text-center">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="input inline-block w-auto"
            />
            <p className="mt-1 text-sm text-stone-500 dark:text-neutral-400">
              {format(new Date(selectedDate), "EEEE d 'de' MMMM, yyyy")}
            </p>
          </div>
          <button
            onClick={() => setSelectedDate(format(addDays(new Date(selectedDate), 1), 'yyyy-MM-dd'))}
            className="btn btn-secondary"
          >
            Siguiente →
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="card">
          <p className="text-sm text-stone-500 dark:text-neutral-400">Total Reservas</p>
          <p className="text-2xl font-bold">{reservations.length}</p>
        </div>
        <div className="card">
          <p className="text-sm text-stone-500 dark:text-neutral-400">Pendientes</p>
          <p className="text-2xl font-bold text-yellow-600">
            {reservations.filter((r: Reservation) => r.status === 'PENDING').length}
          </p>
        </div>
        <div className="card">
          <p className="text-sm text-stone-500 dark:text-neutral-400">Confirmadas</p>
          <p className="text-2xl font-bold text-blue-600">
            {reservations.filter((r: Reservation) => r.status === 'CONFIRMED').length}
          </p>
        </div>
        <div className="card">
          <p className="text-sm text-stone-500 dark:text-neutral-400">Personas Totales</p>
          <p className="text-2xl font-bold">
            {reservations.reduce((sum: number, r: Reservation) => sum + r.partySize, 0)}
          </p>
        </div>
      </div>

      {/* Reservations Timeline */}
      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-cubo-orange border-t-transparent" />
        </div>
      ) : (
        <div className="space-y-4">
          {timeSlots.map((time) => (
            <div key={time} className="card">
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 rounded-lg bg-cubo-orange/10 px-3 py-2 text-center">
                  <Clock className="mx-auto h-4 w-4 text-cubo-orange" />
                  <p className="text-sm font-bold text-cubo-orange">{time}</p>
                </div>
                <div className="flex-1">
                  {groupedReservations[time]?.length === 0 ? (
                    <p className="py-2 text-sm text-stone-400">Sin reservas</p>
                  ) : (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {groupedReservations[time]?.map((reservation: Reservation) => (
                        <div
                          key={reservation.id}
                          className={clsx(
                            'rounded-lg border p-3 transition-all hover:shadow-sm',
                            reservation.status === 'CANCELLED'
                              ? 'border-red-200 bg-red-50 opacity-60'
                              : 'border-stone-200 dark:border-neutral-800 bg-white'
                          )}
                        >
                          <div className="mb-2 flex items-center justify-between">
                            <span className="font-medium">{reservation.clientName}</span>
                            <span
                              className={clsx(
                                'rounded-full px-2 py-0.5 text-xs font-medium',
                                statusConfig[reservation.status]?.color
                              )}
                            >
                              {statusConfig[reservation.status]?.label}
                            </span>
                          </div>
                          <div className="space-y-1 text-sm text-stone-600 dark:text-neutral-400">
                            <div className="flex items-center gap-2">
                              <Users className="h-3 w-3" />
                              <span>{reservation.partySize} personas</span>
                            </div>
                            {reservation.table && (
                              <p>Mesa {reservation.table.number}</p>
                            )}
                            {reservation.clientPhone && (
                              <p>📞 {reservation.clientPhone}</p>
                            )}
                          </div>
                          {reservation.notes && (
                            <p className="mt-2 text-xs text-stone-500 dark:text-neutral-400">
                              📝 {reservation.notes}
                            </p>
                          )}
                          <div className="mt-3 flex gap-1">
                            {reservation.status === 'PENDING' && (
                              <button
                                onClick={() =>
                                  updateStatusMutation.mutate({
                                    id: reservation.id,
                                    status: 'CONFIRMED',
                                  })
                                }
                                className="btn btn-primary text-xs py-1"
                              >
                                <Check className="mr-1 h-3 w-3" /> Confirmar
                              </button>
                            )}
                            {reservation.status === 'CONFIRMED' && (
                              <button
                                onClick={() =>
                                  updateStatusMutation.mutate({
                                    id: reservation.id,
                                    status: 'SEATED',
                                  })
                                }
                                className="btn btn-success text-xs py-1"
                              >
                                Sentar
                              </button>
                            )}
                            {['PENDING', 'CONFIRMED'].includes(reservation.status) && (
                              <>
                                <button
                                  onClick={() => openModal(reservation)}
                                  className="btn btn-secondary text-xs py-1"
                                >
                                  <Edit className="h-3 w-3" />
                                </button>
                                <button
                                  onClick={() => {
                                    if (window.confirm('¿Cancelar reserva?')) {
                                      updateStatusMutation.mutate({
                                        id: reservation.id,
                                        status: 'CANCELLED',
                                      });
                                    }
                                  }}
                                  className="btn btn-danger text-xs py-1"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="mx-4 w-full max-w-md rounded-xl bg-white dark:bg-neutral-900 p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold">
                {editingReservation ? 'Editar Reserva' : 'Nueva Reserva'}
              </h2>
              <button onClick={closeModal} className="text-stone-400 hover:text-stone-600 dark:text-neutral-400">
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit((data: any) => saveMutation.mutate(data))} className="space-y-4">
              <div>
                <label className="label">Nombre del Cliente *</label>
                <input
                  {...register('clientName', { required: true })}
                  className="input"
                />
              </div>
              <div>
                <label className="label">Teléfono</label>
                <input {...register('clientPhone')} className="input" />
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
                  <label className="label">Hora *</label>
                  <select {...register('time', { required: true })} className="input">
                    {timeSlots.map((time) => (
                      <option key={time} value={time}>
                        {time}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Cantidad de Personas *</label>
                  <input
                    type="number"
                    min="1"
                    {...register('partySize', { required: true, min: 1 })}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Mesa</label>
                  <select {...register('tableId')} className="input">
                    <option value="">Sin asignar</option>
                    {tables.map((table: any) => (
                      <option key={table.id} value={table.id}>
                        Mesa {table.number} ({table.capacity} personas)
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="label">Notas</label>
                <textarea {...register('notes')} className="input" rows={2} />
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
