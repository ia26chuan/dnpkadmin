import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { eventsApi } from '@/lib/api';
import { useEventStore } from '@/stores/eventStore';
import { useAuthStore } from '@/stores/authStore';
import { Calendar, LogOut, MapPin, Clock, ChevronRight } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import toast from 'react-hot-toast';

export default function EventSelection() {
  const navigate = useNavigate();
  const { setEvent } = useEventStore();
  const { user, logout } = useAuthStore();

  const { data: eventsData, isLoading } = useQuery({
    queryKey: ['events', 'select'],
    queryFn: () => eventsApi.list({ status: 'PUBLISHED', limit: 50 }),
  });

  const events = eventsData?.data?.data || [];

  const handleSelectEvent = (event: any) => {
    setEvent({
      id: event.id,
      name: event.name,
      date: event.date,
      venue: event.venue,
      startTime: event.startTime,
      endTime: event.endTime,
    });
    toast.success(`Eventos seleccionado: ${event.name}`);
    navigate('/');
  };

  const handleContinueWithoutEvent = () => {
    setEvent(null);
    navigate('/');
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-cubo-orange to-mustard-600">
      <div className="mx-auto max-w-2xl px-4 py-12">
        {/* Header */}
        <div className="mb-8 text-center text-white">
          <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm">
            <Calendar className="h-8 w-8" />
          </div>
          <h1 className="text-3xl font-bold">Hola, {user?.name}</h1>
          <p className="mt-2 text-white/80">Seleccioná el evento para comenzar</p>
        </div>

        {/* Events List */}
        <div className="space-y-3">
          {isLoading ? (
            <div className="flex justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-white border-t-transparent" />
            </div>
          ) : events.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-neutral-900 p-8 text-center shadow-xl">
              <Calendar className="mx-auto mb-4 h-12 w-12 text-stone-300" />
              <p className="text-stone-500 dark:text-neutral-400">No hay eventos activos</p>
              <button
                onClick={handleContinueWithoutEvent}
                className="mt-4 text-sm text-cubo-orange hover:underline"
              >
                Continuar sin evento
              </button>
            </div>
          ) : (
            events.map((event: any) => (
              <button
                key={event.id}
                onClick={() => handleSelectEvent(event)}
                className="group w-full rounded-2xl bg-white dark:bg-neutral-900 p-5 text-left shadow-xl transition-all hover:scale-[1.02] hover:shadow-2xl"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-xl bg-cubo-orange/10">
                    {(event as any).imageUrl ? (
                      <img
                        src={(event as any).imageUrl}
                        alt=""
                        className="h-14 w-14 rounded-xl object-cover"
                      />
                    ) : (
                      <Calendar className="h-6 w-6 text-cubo-orange" />
                    )}
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-stone-900 dark:text-neutral-50 group-hover:text-cubo-orange">
                      {event.name}
                    </h3>
                    <div className="mt-1 flex flex-wrap gap-3 text-sm text-stone-500 dark:text-neutral-400">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {event.startTime} - {event.endTime}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {event.venue}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-stone-400">
                      {format(new Date(event.date), "EEEE d 'de' MMMM", { locale: es })}
                    </p>
                  </div>
                  <ChevronRight className="h-5 w-5 text-stone-300 group-hover:text-cubo-orange" />
                </div>
              </button>
            ))
          )}
        </div>

        {/* Bottom Actions */}
        <div className="mt-8 flex flex-col items-center gap-3">
          {events.length > 0 && (
            <button
              onClick={handleContinueWithoutEvent}
              className="text-sm text-white/70 hover:text-white"
            >
              Continuar sin evento seleccionado
            </button>
          )}
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-sm text-white/50 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            Cerrar sesión
          </button>
        </div>
      </div>
    </div>
  );
}
