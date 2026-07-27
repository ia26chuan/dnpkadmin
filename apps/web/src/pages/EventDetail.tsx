import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import api from '@/lib/api';
import { eventsApi } from '@/lib/api';
import { clsx } from 'clsx';
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Users,
  DollarSign,
  Tag,
  CheckCircle,
  X as XIcon,
  Plus,
  ZoomIn,
  XCircle,
  Trash2,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import { format } from 'date-fns';
import StatCard from '@/components/ui/StatCard';
import SearchableSelect from '@/components/ui/SearchableSelect';

type Tab = 'resumen' | 'tickets' | 'productos' | 'metricas';

interface EventData {
  id: string;
  name: string;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  venue: string;
  capacity: number;
  ticketPrice: number;
  status: string;
  isPublic: boolean;
  soldCount?: number;
}

interface Ticket {
  id: string;
  ticketCode: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  quantity: number;
  totalPaid: number;
  status: string;
  checkedInAt: string | null;
}

interface EventProduct {
  id: string;
  productId: string;
  name: string;
  price: number;
  quantity?: number;
}

interface Product {
  id: string;
  name: string;
  price: number;
}

const statusConfig: Record<string, { label: string; color: string }> = {
  DRAFT: { label: 'Borrador', color: 'bg-stone-100 dark:bg-neutral-800 text-stone-700 dark:text-neutral-300' },
  PUBLISHED: { label: 'Publicado', color: 'bg-green-100 text-green-700' },
  SOLD_OUT: { label: 'Agotado', color: 'bg-yellow-100 text-yellow-700' },
  CANCELLED: { label: 'Cancelado', color: 'bg-red-100 text-red-700' },
  COMPLETED: { label: 'Finalizado', color: 'bg-blue-100 text-blue-700' },
};

const ticketStatusConfig: Record<string, { label: string; color: string }> = {
  ACTIVE: { label: 'Activa', color: 'bg-green-100 text-green-700' },
  CANCELLED: { label: 'Cancelada', color: 'bg-red-100 text-red-700' },
  CHECKED_IN: { label: 'Check-in', color: 'bg-blue-100 text-blue-700' },
  REFUNDED: { label: 'Reembolsada', color: 'bg-yellow-100 text-yellow-700' },
};

export default function EventDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = (searchParams.get('tab') || 'resumen') as Tab;
  const setActiveTab = (tab: Tab) => setSearchParams({ tab });
  const [showLightbox, setShowLightbox] = useState(false);
  const [showTicketModal, setShowTicketModal] = useState(false);
  const [showAddProductModal, setShowAddProductModal] = useState(false);

  const {
    register: registerTicket,
    handleSubmit: handleSubmitTicket,
    reset: resetTicket,
  } = useForm();

  const {
    handleSubmit: handleSubmitProduct,
    reset: resetProduct,
    setValue: setValueProduct,
    watch: watchProduct,
  } = useForm();

  const watchedProductId = watchProduct('productId');

  const { data: eventData, isLoading: eventLoading } = useQuery({
    queryKey: ['event', id],
    queryFn: () => eventsApi.get(id!),
    enabled: !!id,
  });

  const { data: ticketsData, isLoading: ticketsLoading } = useQuery({
    queryKey: ['event-tickets', id],
    queryFn: () => eventsApi.getTickets(id!),
    enabled: !!id && activeTab === 'tickets',
  });

  const { data: productsData, isLoading: productsLoading } = useQuery({
    queryKey: ['event-products', id],
    queryFn: () => eventsApi.getProducts(id!),
    enabled: !!id && activeTab === 'productos',
  });

  useQuery({
    queryKey: ['event-metrics', id],
    queryFn: () => eventsApi.getMetrics(id!),
    enabled: !!id && activeTab === 'metricas',
  });

  const { data: allProductsData } = useQuery({
    queryKey: ['products-list'],
    queryFn: () => api.get('/products'),
    enabled: activeTab === 'productos',
  });

  const createTicketMutation = useMutation({
    mutationFn: (data: any) => eventsApi.createTicket(id!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['event-tickets', id] });
      queryClient.invalidateQueries({ queryKey: ['event', id] });
      toast.success('Entrada creada');
      setShowTicketModal(false);
      resetTicket();
    },
  });

  const checkInMutation = useMutation({
    mutationFn: (ticketId: string) => eventsApi.checkInTicket(ticketId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['event-tickets', id] });
      toast.success('Check-in realizado');
    },
  });

  const cancelTicketMutation = useMutation({
    mutationFn: (ticketId: string) => eventsApi.cancelTicket(ticketId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['event-tickets', id] });
      toast.success('Entrada cancelada');
    },
  });

  const addProductMutation = useMutation({
    mutationFn: (data: any) => eventsApi.addProduct(id!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['event-products', id] });
      toast.success('Producto agregado');
      setShowAddProductModal(false);
      resetProduct();
    },
  });

  const removeProductMutation = useMutation({
    mutationFn: (productId: string) => eventsApi.removeProduct(id!, productId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['event-products', id] });
      toast.success('Producto eliminado');
    },
  });

  const event: EventData | undefined = eventData?.data?.data;
  const tickets: Ticket[] = ticketsData?.data?.data || [];
  const eventProducts: EventProduct[] = productsData?.data?.data || [];
  const allProducts: Product[] = allProductsData?.data?.data || [];
  const metricsDataComputed = {
    totalTickets: tickets.length,
    checkedIn: tickets.filter((t) => t.status === 'CHECKED_IN').length,
    revenue: tickets.reduce((sum, t) => sum + (t.totalPaid || 0), 0),
    checkInRate:
      tickets.length > 0
        ? Math.round(
            (tickets.filter((t) => t.status === 'CHECKED_IN').length /
              tickets.length) *
              100
          )
        : 0,
    ticketsByStatus: tickets.reduce(
      (acc: Record<string, number>, t) => {
        acc[t.status] = (acc[t.status] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>
    ),
  };

  const tabs: { key: Tab; label: string }[] = [
    { key: 'resumen', label: 'Resumen' },
    { key: 'tickets', label: 'Tickets' },
    { key: 'productos', label: 'Productos' },
    { key: 'metricas', label: 'Metricas' },
  ];

  if (eventLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-cubo-orange border-t-transparent" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="py-20 text-center text-stone-500 dark:text-neutral-400">
        Evento no encontrado
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/events')}
          className="rounded-lg p-2 text-stone-400 hover:bg-stone-100 dark:bg-neutral-800 hover:text-stone-600 dark:text-neutral-400"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex-1">
          <div className="flex items-start gap-4">
            {(event as any).imageUrl && (
              <img
                src={(event as any).imageUrl}
                alt={event.name}
                className="h-24 w-24 rounded-xl object-cover border-2 border-stone-200 dark:border-neutral-800 shadow-sm flex-shrink-0"
              />
            )}
            <div>
              <h1 className="text-2xl font-bold text-stone-900 dark:text-neutral-50">{event.name}</h1>
              <span
                className={clsx(
                  'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
                  statusConfig[event.status]?.color
                )}
              >
                {statusConfig[event.status]?.label}
              </span>
            </div>
          </div>
          {event.description && (
            <p className="mt-2 text-sm text-stone-500 dark:text-neutral-400">{event.description}</p>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-stone-200 dark:border-neutral-800">
        <nav className="-mb-px flex gap-6">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={clsx(
                'whitespace-nowrap border-b-2 py-3 text-sm font-medium transition-colors',
                activeTab === tab.key
                  ? 'border-cubo-orange text-cubo-orange'
                  : 'border-transparent text-stone-500 dark:text-neutral-400 hover:border-stone-300 dark:border-neutral-700 hover:text-stone-700 dark:text-neutral-300'
              )}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="min-h-[400px]">
        {/* Resumen Tab */}
        {activeTab === 'resumen' && (
          <div className="space-y-4">
            {/* Event Flyer */}
            {(event as any).imageUrl && (
              <div
                className="card p-2 cursor-pointer relative group"
                onClick={() => setShowLightbox(true)}
              >
                <img
                  src={(event as any).imageUrl}
                  alt={event.name}
                  className="w-full max-h-96 object-contain rounded-lg"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors rounded-lg flex items-center justify-center">
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 rounded-full p-3 shadow-lg">
                    <ZoomIn className="h-6 w-6 text-stone-700 dark:text-neutral-300" />
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="card">
              <div className="flex items-center gap-3">
                <div className="rounded-full bg-blue-100 p-3">
                  <Calendar className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-stone-500 dark:text-neutral-400">Fecha</p>
                  <p className="text-lg font-bold">
                    {event.date
                      ? format(new Date(event.date), 'dd/MM/yyyy')
                      : '-'}
                  </p>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="flex items-center gap-3">
                <div className="rounded-full bg-green-100 p-3">
                  <Clock className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <p className="text-sm text-stone-500 dark:text-neutral-400">Horario</p>
                  <p className="text-lg font-bold">
                    {event.startTime} - {event.endTime}
                  </p>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="flex items-center gap-3">
                <div className="rounded-full bg-purple-100 p-3">
                  <MapPin className="h-6 w-6 text-purple-600" />
                </div>
                <div>
                  <p className="text-sm text-stone-500 dark:text-neutral-400">Lugar</p>
                  <p className="text-lg font-bold">{event.venue}</p>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="flex items-center gap-3">
                <div className="rounded-full bg-mustard-100 p-3">
                  <Users className="h-6 w-6 text-mustard-600" />
                </div>
                <div>
                  <p className="text-sm text-stone-500 dark:text-neutral-400">Capacidad</p>
                  <p className="text-lg font-bold">
                    {event.soldCount || 0} / {event.capacity}
                  </p>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="flex items-center gap-3">
                <div className="rounded-full bg-yellow-100 p-3">
                  <DollarSign className="h-6 w-6 text-yellow-600" />
                </div>
                <div>
                  <p className="text-sm text-stone-500 dark:text-neutral-400">Precio de Entrada</p>
                  <p className="text-lg font-bold">
                    ${event.ticketPrice.toLocaleString()}
                  </p>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="flex items-center gap-3">
                <div className="rounded-full bg-stone-100 dark:bg-neutral-800 p-3">
                  <Tag className="h-6 w-6 text-stone-600 dark:text-neutral-400" />
                </div>
                <div>
                  <p className="text-sm text-stone-500 dark:text-neutral-400">Visibilidad</p>
                  <p className="text-lg font-bold">
                    {event.isPublic ? 'Publico' : 'Privado'}
                  </p>
                </div>
              </div>
            </div>
          </div>
          </div>
        )}

        {/* Tickets Tab */}
        {activeTab === 'tickets' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                Entradas ({tickets.length})
              </h2>
              <button
                onClick={() => setShowTicketModal(true)}
                className="btn btn-primary"
              >
                <Plus className="mr-2 h-4 w-4" />
                Nuevo Ticket
              </button>
            </div>

            <div className="card overflow-hidden p-0">
              <table className="w-full">
                <thead className="bg-stone-50 dark:bg-neutral-800">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                      Codigo
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                      Comprador
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                      Cantidad
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                      Total Pagado
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                      Estado
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                      Check-in
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 dark:divide-neutral-800">
                  {ticketsLoading ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center">
                        <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-cubo-orange border-t-transparent" />
                      </td>
                    </tr>
                  ) : tickets.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-8 text-center text-stone-500 dark:text-neutral-400"
                      >
                        No hay entradas vendidas
                      </td>
                    </tr>
                  ) : (
                    tickets.map((ticket) => (
                      <tr key={ticket.id} className="hover:bg-stone-50 dark:hover:bg-neutral-800/50">
                        <td className="px-4 py-3">
                          <span className="font-mono text-sm font-bold text-cubo-orange">
                            {ticket.ticketCode}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm">
                          <p className="font-medium">{ticket.buyerName}</p>
                          <p className="text-xs text-stone-500 dark:text-neutral-400">
                            {ticket.buyerEmail}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-sm">{ticket.quantity}</td>
                        <td className="px-4 py-3 text-sm font-medium">
                          ${ticket.totalPaid.toLocaleString()}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={clsx(
                              'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
                              ticketStatusConfig[ticket.status]?.color
                            )}
                          >
                            {ticketStatusConfig[ticket.status]?.label}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-stone-500 dark:text-neutral-400">
                          {ticket.checkedInAt
                            ? format(
                                new Date(ticket.checkedInAt),
                                'dd/MM/yyyy HH:mm'
                              )
                            : '-'}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {ticket.status === 'ACTIVE' && (
                              <>
                                <button
                                  onClick={() =>
                                    checkInMutation.mutate(ticket.id)
                                  }
                                  className="rounded p-1 text-stone-400 hover:text-green-500"
                                  title="Check-in"
                                >
                                  <CheckCircle className="h-5 w-5" />
                                </button>
                                <button
                                  onClick={() =>
                                    cancelTicketMutation.mutate(ticket.id)
                                  }
                                  className="rounded p-1 text-stone-400 hover:text-red-500"
                                  title="Cancelar"
                                >
                                  <XCircle className="h-5 w-5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Productos Tab */}
        {activeTab === 'productos' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                Productos del Evento ({eventProducts.length})
              </h2>
              <button
                onClick={() => setShowAddProductModal(true)}
                className="btn btn-primary"
              >
                <Plus className="mr-2 h-4 w-4" />
                Agregar Producto
              </button>
            </div>

            <div className="card overflow-hidden p-0">
              <table className="w-full">
                <thead className="bg-stone-50 dark:bg-neutral-800">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                      Producto
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                      Precio
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 dark:divide-neutral-800">
                  {productsLoading ? (
                    <tr>
                      <td colSpan={3} className="px-4 py-8 text-center">
                        <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-cubo-orange border-t-transparent" />
                      </td>
                    </tr>
                  ) : eventProducts.length === 0 ? (
                    <tr>
                      <td
                        colSpan={3}
                        className="px-4 py-8 text-center text-stone-500 dark:text-neutral-400"
                      >
                        No hay productos asignados al evento
                      </td>
                    </tr>
                  ) : (
                    eventProducts.map((product) => (
                      <tr key={product.id} className="hover:bg-stone-50 dark:hover:bg-neutral-800/50">
                        <td className="px-4 py-3 font-medium">
                          {product.name}
                        </td>
                        <td className="px-4 py-3 text-sm">
                          ${product.price.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() =>
                              removeProductMutation.mutate(product.productId)
                            }
                            className="rounded p-1 text-stone-400 hover:text-red-500"
                          >
                            <Trash2 className="h-5 w-5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Metricas Tab */}
        {activeTab === 'metricas' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                title="Tickets Vendidos"
                value={metricsDataComputed.totalTickets}
                icon={<Tag className="h-6 w-6" />}
                color="orange"
              />
              <StatCard
                title="Check-ins Realizados"
                value={metricsDataComputed.checkedIn}
                icon={<CheckCircle className="h-6 w-6" />}
                color="green"
              />
              <StatCard
                title="Ingresos"
                value={`$${metricsDataComputed.revenue.toLocaleString()}`}
                icon={<DollarSign className="h-6 w-6" />}
                color="blue"
              />
              <StatCard
                title="Tasa de Check-in"
                value={`${metricsDataComputed.checkInRate}%`}
                icon={<Users className="h-6 w-6" />}
                color="purple"
              />
            </div>

            {/* Simple bar chart */}
            <div className="card">
              <h3 className="mb-4 text-lg font-semibold">
                Tickets por Estado
              </h3>
              <div className="space-y-3">
                {Object.entries(metricsDataComputed.ticketsByStatus).map(
                  ([status, count]) => {
                    const maxCount = Math.max(
                      ...Object.values(metricsDataComputed.ticketsByStatus),
                      1
                    );
                    const percentage = (count / maxCount) * 100;
                    return (
                      <div key={status} className="flex items-center gap-4">
                        <span className="w-28 text-sm font-medium text-stone-600 dark:text-neutral-400">
                          {ticketStatusConfig[status]?.label || status}
                        </span>
                        <div className="flex-1">
                          <div className="h-6 rounded bg-stone-100 dark:bg-neutral-800">
                            <div
                              className="h-6 rounded bg-cubo-orange transition-all"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                        <span className="w-12 text-right text-sm font-bold">
                          {count}
                        </span>
                      </div>
                    );
                  }
                )}
                {Object.keys(metricsDataComputed.ticketsByStatus).length ===
                  0 && (
                  <p className="py-8 text-center text-stone-500 dark:text-neutral-400">
                    No hay datos de tickets aun
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* New Ticket Modal */}
      {showTicketModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="mx-4 max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl bg-white dark:bg-neutral-900 p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold">Nueva Entrada</h2>
              <button
                onClick={() => {
                  setShowTicketModal(false);
                  resetTicket();
                }}
                className="text-stone-400 hover:text-stone-600 dark:text-neutral-400"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <form
              onSubmit={handleSubmitTicket((data: any) => createTicketMutation.mutate(data))}
              className="space-y-4"
            >
              <div>
                <label className="label">Nombre del Comprador *</label>
                <input
                  {...registerTicket('buyerName', { required: true })}
                  className="input"
                  placeholder="Nombre completo"
                />
              </div>

              <div>
                <label className="label">Email</label>
                <input
                  type="email"
                  {...registerTicket('buyerEmail')}
                  className="input"
                  placeholder="correo@ejemplo.com"
                />
              </div>

              <div>
                <label className="label">Telefono</label>
                <input
                  {...registerTicket('buyerPhone')}
                  className="input"
                  placeholder="+54 11 1234-5678"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Cantidad *</label>
                  <input
                    type="number"
                    {...registerTicket('quantity', {
                      required: true,
                      min: 1,
                    })}
                    className="input"
                    defaultValue={1}
                  />
                </div>
                <div>
                  <label className="label">Total Pagado *</label>
                  <input
                    type="number"
                    step="0.01"
                    {...registerTicket('totalPaid', {
                      required: true,
                      min: 0,
                    })}
                    className="input"
                    defaultValue={event.ticketPrice}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowTicketModal(false);
                    resetTicket();
                  }}
                  className="btn btn-secondary"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={createTicketMutation.isPending}
                  className="btn btn-primary"
                >
                  {createTicketMutation.isPending
                    ? 'Creando...'
                    : 'Crear Entrada'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Product Modal */}
      {showAddProductModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="mx-4 max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl bg-white dark:bg-neutral-900 p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold">Agregar Producto</h2>
              <button
                onClick={() => {
                  setShowAddProductModal(false);
                  resetProduct();
                }}
                className="text-stone-400 hover:text-stone-600 dark:text-neutral-400"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <form
              onSubmit={handleSubmitProduct((data: any) => addProductMutation.mutate(data))}
              className="space-y-4"
            >
              <div>
                <label className="label">Producto *</label>
                <SearchableSelect
                  options={[{ value: '', label: 'Seleccionar producto...' }, ...allProducts.map((p: Product) => ({ value: p.id, label: `${p.name} - $${p.price.toLocaleString()}` }))]}
                  value={watchedProductId || ''}
                  onChange={(val) => setValueProduct('productId', val)}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddProductModal(false);
                    resetProduct();
                  }}
                  className="btn btn-secondary"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={addProductMutation.isPending}
                  className="btn btn-primary"
                >
                  {addProductMutation.isPending ? 'Agregando...' : 'Agregar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Image Lightbox */}
      {showLightbox && (event as any).imageUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
          onClick={() => setShowLightbox(false)}
        >
          <button
            onClick={() => setShowLightbox(false)}
            className="absolute top-4 right-4 text-white/80 hover:text-white z-10"
          >
            <XIcon className="h-8 w-8" />
          </button>
          <img
            src={(event as any).imageUrl}
            alt={event.name}
            className="max-h-[90vh] max-w-[90vw] object-contain rounded-lg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
          <p className="absolute bottom-4 text-white/80 text-sm">{event.name}</p>
        </div>
      )}
    </div>
  );
}
