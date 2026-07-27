import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ticketsApi } from '@/lib/api';
import { clsx } from 'clsx';
import { Clock, Check, ChefHat, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { io } from 'socket.io-client';

export default function KitchenDisplay() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const socket = io(import.meta.env.VITE_API_URL || window.location.origin, { path: '/socket.io' });
    socket.on('new:sale', () => {
      toast('¡Nuevo pedido!', { icon: '🔔' });
      queryClient.invalidateQueries({ queryKey: ['kitchen'] });
    });
    return () => { socket.disconnect(); };
  }, [queryClient]);

  const { data: tickets = [], isLoading } = useQuery({
    queryKey: ['kitchen'],
    queryFn: async () => {
      const res = await ticketsApi.getKitchenTickets();
      return res.data?.data || [];
    },
    refetchInterval: 5000,
  });

  const deliverItemMutation = useMutation({
    mutationFn: (itemId: string) => ticketsApi.deliverItem(itemId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kitchen'] });
      toast.success('Item entregado');
    },
  });

  const deliverOrderMutation = useMutation({
    mutationFn: async (ticket: any) => {
      const pendingItems = ticket.items.filter((i: any) => i.tipoEntrega === 'COCINA' && i.status !== 'DELIVERED');
      for (const item of pendingItems) {
        await ticketsApi.deliverItem(item.id);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kitchen'] });
      toast.success('¡Pedido completo entregado!');
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-stone-900 dark:text-neutral-50">
            <ChefHat className="h-7 w-7 text-cubo-orange" />
            Cocina
          </h1>
          <p className="text-sm text-stone-500 dark:text-neutral-400">
            Pedidos de comida para entregar
          </p>
        </div>
        <div className="rounded-full bg-orange-100 dark:bg-orange-900/30 px-4 py-2 text-sm font-bold text-orange-700 dark:text-orange-400">
          {tickets.length} pedido(s) pendiente(s)
        </div>
      </div>

      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-cubo-orange border-t-transparent" />
        </div>
      ) : tickets.length === 0 ? (
        <div className="flex h-64 flex-col items-center justify-center text-stone-500 dark:text-neutral-400">
          <ChefHat className="mb-4 h-14 w-14" />
          <p className="text-lg font-medium">No hay pedidos pendientes</p>
          <p className="text-sm">Los nuevos pedidos aparecerán aquí</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {tickets.map((ticket: any) => {
            const items = ticket.items.filter((i: any) => i.tipoEntrega === 'COCINA');
            const minutos = Math.floor((Date.now() - new Date(ticket.createdAt).getTime()) / 60000);
            const urgente = minutos >= 15;

            return (
              <div
                key={ticket.id}
                className={clsx(
                  'rounded-xl border-2 bg-white dark:bg-neutral-900 p-4',
                  urgente ? 'border-red-400 dark:border-red-600' : 'border-orange-200 dark:border-orange-800'
                )}
              >
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <p className="text-lg font-bold text-stone-900 dark:text-neutral-50">
                      Pedido #{ticket.orderNumber}
                    </p>
                    <p className="text-xs text-stone-500 dark:text-neutral-400">
                      <Clock className="inline h-3 w-3 mr-1" />
                      {minutos} min
                    </p>
                  </div>
                  {ticket.biperNumber && (
                    <span className="rounded-lg bg-cubo-orange px-3 py-1 text-lg font-bold text-white">
                      BIPER #{ticket.biperNumber}
                    </span>
                  )}
                </div>

                <div className="mb-3 text-xs text-stone-500 dark:text-neutral-400">
                  <p className="flex items-center gap-1">
                    <User className="h-3 w-3" />
                    {ticket.user?.name}
                  </p>
                  {ticket.table && (
                    <p>Mesa {ticket.table.number}</p>
                  )}
                </div>

                <div className="space-y-2">
                  {items.map((item: any) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between rounded-lg bg-stone-50 dark:bg-neutral-800 p-2"
                    >
                      <div className="flex-1">
                        <p className="font-medium text-stone-900 dark:text-neutral-100">
                          {item.quantity}x {item.product?.name}
                        </p>
                        {item.modifiers?.length > 0 && (
                          <p className="text-xs text-stone-500 dark:text-neutral-400">
                            {item.modifiers.map((m: any) => m.name).join(', ')}
                          </p>
                        )}
                        {item.notes && (
                          <p className="text-xs text-stone-500 dark:text-neutral-400 italic">
                            {item.notes}
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => deliverItemMutation.mutate(item.id)}
                        disabled={item.status === 'DELIVERED'}
                        className={clsx(
                          'rounded-lg p-1.5',
                          item.status === 'DELIVERED'
                            ? 'bg-green-100 text-green-500'
                            : 'bg-orange-100 text-orange-600 hover:bg-orange-200'
                        )}
                      >
                        <Check className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>

                {items.some((i: any) => i.status !== 'DELIVERED') && (
                  <button
                    onClick={() => deliverOrderMutation.mutate(ticket)}
                    className="mt-3 w-full rounded-lg bg-green-600 px-4 py-2 text-sm font-bold text-white hover:bg-green-700 transition-colors"
                  >
                    Entregar todo
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
