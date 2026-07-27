import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ticketsApi } from '@/lib/api';
import {
  Wine,
  QrCode,
  Check,
  Clock,
  User,
  Package,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { clsx } from 'clsx';

export default function BarDisplay() {
  const queryClient = useQueryClient();
  const [qrInput, setQrInput] = useState('');

  const { data: tickets = [], isLoading } = useQuery({
    queryKey: ['bar'],
    queryFn: async () => {
      const res = await ticketsApi.getBarTickets();
      return res.data?.data || [];
    },
    refetchInterval: 5000,
  });

  const deliverByQrMutation = useMutation({
    mutationFn: (token: string) => ticketsApi.deliverByQr(token),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bar'] });
      toast.success('¡Pedido entregado!');
      setQrInput('');
    },
    onError: () => toast.error('QR no encontrado'),
  });

  const deliverItemMutation = useMutation({
    mutationFn: (itemId: string) => ticketsApi.deliverItem(itemId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bar'] });
      toast.success('Item entregado');
    },
  });

  const handleQrSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qrInput.trim()) return;
    deliverByQrMutation.mutate(qrInput.trim());
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-stone-900 dark:text-neutral-50">
            <Wine className="h-7 w-7 text-cubo-orange" />
            Pantalla de Barra
          </h1>
          <p className="text-sm text-stone-500 dark:text-neutral-400">
            Pedidos con alcohol para entregar
          </p>
        </div>

        <form onSubmit={handleQrSubmit} className="flex items-center gap-2">
          <div className="relative">
            <QrCode className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-stone-400" />
            <input
              value={qrInput}
              onChange={(e) => setQrInput(e.target.value)}
              placeholder="Escanear pegar QR..."
              autoFocus
              className="input pl-10 w-64"
            />
          </div>
          <button type="submit" className="btn btn-primary">
            <Check className="mr-2 h-4 w-4" />
            Entregar todo
          </button>
        </form>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-stone-500 dark:text-neutral-400">Pendientes</p>
          <p className="mt-1 text-2xl font-bold text-cubo-orange">{tickets.length}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-stone-500 dark:text-neutral-400">Items</p>
          <p className="mt-1 text-2xl font-bold text-stone-900 dark:text-neutral-50">
            {tickets.reduce((sum: number, t: any) => sum + t.items.filter((i: any) => i.status !== 'DELIVERED').length, 0)}
          </p>
        </div>
      </div>

      {/* Tickets grid */}
      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-cubo-orange border-t-transparent" />
        </div>
      ) : tickets.length === 0 ? (
        <div className="flex h-64 flex-col items-center justify-center text-stone-500 dark:text-neutral-400">
          <Wine className="mb-4 h-14 w-14" />
          <p className="text-lg font-medium">No hay pedidos pendientes en barra</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {tickets.map((ticket: any) => {
            const itemsPendientes = ticket.items.filter((i: any) => i.status !== 'DELIVERED');
            const itemsEntregados = ticket.items.filter((i: any) => i.status === 'DELIVERED');
            const minutos = Math.floor((Date.now() - new Date(ticket.createdAt).getTime()) / 60000);
            const urgente = minutos >= 10;

            return (
              <div
                key={ticket.id}
                className={clsx(
                  'rounded-xl border-2 bg-white dark:bg-neutral-900 p-4 shadow-sm',
                  urgente ? 'border-red-300 dark:border-red-700' : 'border-stone-200 dark:border-neutral-800'
                )}
              >
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-stone-900 dark:text-neutral-50">
                      Venta #{ticket.orderNumber}
                    </p>
                    <p className="text-xs text-stone-500 dark:text-neutral-400">
                      <Clock className="inline h-3 w-3 mr-1" />
                      {minutos} min
                    </p>
                  </div>
                  {urgente && (
                    <span className="rounded-full bg-red-100 dark:bg-red-900/30 px-2 py-1 text-xs font-medium text-red-700 dark:text-red-400">
                      Urgente
                    </span>
                  )}
                </div>

                <div className="mb-3 text-xs text-stone-500 dark:text-neutral-400">
                  <p className="flex items-center gap-1">
                    <User className="h-3 w-3" />
                    {ticket.user?.name}
                  </p>
                  {ticket.cashRegister && (
                    <p className="flex items-center gap-1">
                      <Package className="h-3 w-3" />
                      {ticket.cashRegister.name}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  {itemsPendientes.map((item: any) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between rounded-lg bg-stone-50 dark:bg-neutral-800 p-2"
                    >
                      <div>
                        <p className="text-sm font-medium text-stone-900 dark:text-neutral-100">
                          {item.quantity}x {item.product?.name}
                        </p>
                        {item.modifiers?.length > 0 && (
                          <p className="text-xs text-stone-500 dark:text-neutral-400">
                            {item.modifiers.map((m: any) => m.name).join(', ')}
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => deliverItemMutation.mutate(item.id)}
                        className="rounded-lg bg-cubo-orange/10 p-1.5 text-cubo-orange hover:bg-cubo-orange/20"
                        title="Marcar entregado"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  {itemsEntregados.length > 0 && (
                    <div className="pt-2 border-t border-stone-200 dark:border-neutral-800 space-y-1">
                      {itemsEntregados.map((item: any) => (
                        <div key={item.id} className="flex items-center justify-between text-stone-400 dark:text-neutral-500 line-through">
                          <span className="text-sm">{item.quantity}x {item.product?.name}</span>
                          <Check className="h-3 w-3" />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  onClick={() => deliverByQrMutation.mutate(ticket.qrToken)}
                  className="mt-3 w-full btn btn-primary text-sm py-2"
                >
                  Entregar todo
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
