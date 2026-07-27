import { useState, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { productsApi, categoriesApi, eventsApi, cashRegisterApi, paymentsApi } from '@/lib/api';
import { usePOSStore } from '@/stores/posStore';
import { useDebouncedSearch } from '@/hooks/useDebounce';
import { clsx } from 'clsx';
import {
  Search,
  Plus,
  Minus,
  ShoppingCart,
  X,
  Star,
  StickyNote,
  CreditCard,
  Calendar,
  Wallet,
} from 'lucide-react';
import toast from 'react-hot-toast';
import SearchableSelect from '@/components/ui/SearchableSelect';

export default function POS() {
  const { search, setSearch, debouncedSearch } = useDebouncedSearch();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [showFavorites, setShowFavorites] = useState(false);
  const [tipoFilter, setTipoFilter] = useState<string | null>(null); // CAJA, BARRA, COCINA
  const searchInputRef = useRef<HTMLInputElement>(null);
  const {
    cart,
    addToCart,
    removeFromCart,
    updateCartItem,
    clearCart,
    getSubtotal,
    getTotal,
    checkout,
    biperNumber,
    setBiperNumber,
    cashRegisterId,
    setCashRegister,
    tableId,
    setTable,
    notes,
    setNotes,
    customerCount,
    setCustomerCount,
    eventId,
    setEvent,
  } = usePOSStore();

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showBiperPrompt, setShowBiperPrompt] = useState(false);
  const [biperInput, setBiperInput] = useState('');

  // Fetch categories
  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.list(),
  });

  const categories = categoriesData?.data?.data || [];

  // Fetch products
  const { data: productsData, isLoading } = useQuery({
    queryKey: ['products', debouncedSearch, selectedCategory, showFavorites],
    queryFn: () =>
      productsApi.list({
        search: debouncedSearch,
        favorites: showFavorites,
        isActive: 'true',
        limit: 200,
      }),
  });

  // Filter by tipoEntrega client-side
  const allProducts = productsData?.data?.data || [];
  const products = tipoFilter
    ? allProducts.filter((p: any) => p.category?.tipoEntrega === tipoFilter)
    : allProducts;

  // Fetch tables
  const { data: tablesData } = useQuery({
    queryKey: ['tables'],
    queryFn: () => import('@/lib/api').then((m) => m.tablesApi.list()),
  });

  // Fetch active events
  const { data: eventsData } = useQuery({
    queryKey: ['events', 'pos'],
    queryFn: () => eventsApi.list({ status: 'PUBLISHED', limit: 20 }),
  });

  // Fetch cash registers
  const { data: cashRegistersData } = useQuery({
    queryKey: ['cash-registers'],
    queryFn: () => cashRegisterApi.list(),
  });

  // Fetch payment methods
  const { data: paymentMethodsData } = useQuery({
    queryKey: ['payment-methods'],
    queryFn: () => paymentsApi.getMethods(),
  });

  const tables = tablesData?.data?.data || [];
  const events = eventsData?.data?.data || [];
  const cashRegisters = cashRegistersData?.data?.data || [];
  const paymentMethods = paymentMethodsData?.data?.data || [];

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      // Ctrl+F or Cmd+F to focus search
      if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      // Escape to clear search
      if (e.key === 'Escape') {
        setSearch('');
        searchInputRef.current?.blur();
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [setSearch]);

  const handleAddToCart = (product: any) => {
    if (product.trackStock && product.stock <= 0) {
      toast.error('Producto sin stock');
      return;
    }

    addToCart({
      productId: product.id,
      name: product.name,
      price: Number(product.price),
      quantity: 1,
      tipoEntrega: product.category?.tipoEntrega || 'CAJA',
      modifiers: product.modifiers?.map((m: any) => ({
        name: m.name,
        additionalPrice: 0,
      })),
    });
    toast.success(`${product.name} agregado`, { duration: 1000 });
  };

  const handleOpenPayment = () => {
    if (cart.length === 0) {
      toast.error('El carrito está vacío');
      return;
    }
    if (!cashRegisterId) {
      toast.error('Seleccioná una caja');
      return;
    }
    const hasCocina = cart.some((i) => i.tipoEntrega === 'COCINA');
    if (hasCocina && !biperNumber) {
      setBiperInput('');
      setShowBiperPrompt(true);
      return;
    }
    setShowPaymentModal(true);
  };

  const confirmBiper = () => {
    const num = parseInt(biperInput, 10);
    if (!num || num < 1) {
      toast.error('Ingresá un número de biper válido');
      return;
    }
    setBiperNumber(num);
    setShowBiperPrompt(false);
    setShowPaymentModal(true);
  };

  const handleCheckout = async () => {
    if (!selectedPaymentMethod) {
      toast.error('Seleccioná un medio de pago');
      return;
    }
    setIsProcessing(true);
    try {
      const order = await checkout(selectedPaymentMethod);
      setShowPaymentModal(false);
      toast.success('¡Venta registrada!', { icon: '✅' });
      setTimeout(() => printAllTickets(order), 200);
    } catch (error: any) {
      toast.error(error.message || 'Error al cobrar');
    } finally {
      setIsProcessing(false);
    }
  };

  const printAllTickets = (order: any) => {
    if (!order) return;

    const cajaNum = order.cashRegister?.name?.replace(/\D/g, '') || '';
    const tickets: string[] = [];

    const buildTicket = (ticketType: string, items: any[]) => {
      if (items.length === 0) return;
      const subtotal = items.reduce((s: number, i: any) => s + Number(i.subtotal), 0);

      let extra = '';
      if (ticketType === 'BARRA' && order.qrToken) {
        const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(order.qrToken)}&size=150x150&margin=0`;
        extra = `<div style="text-align:center;margin-top:15px;border-top:1px dashed #333;padding-top:10px;">
          <p style="font-size:11px;margin:4px 0;">Escaneá este código para retirar en barra</p>
          <img src="${qrUrl}" width="150" height="150" style="margin:10px auto;display:block;" />
        </div>`;
      }
      if (ticketType === 'COCINA' && order.biperNumber) {
        extra = `<div style="text-align:center;margin-top:15px;border-top:1px dashed #333;padding-top:10px;">
          <p style="font-size:24px;font-weight:bold;margin:0;">BIPER #${order.biperNumber}</p>
        </div>`;
      }

      tickets.push(`<div style="font-family:monospace;font-size:12px;margin:0;padding:15px;max-width:300px;">
        <div style="text-align:center;font-weight:bold;">CUBO</div>
        <div style="text-align:center;font-size:10px;">Venta #${order.orderNumber}</div>
        ${order.user ? `<div style="text-align:center;font-size:10px;">Cajero: ${order.user.name}</div>` : ''}
        ${cajaNum ? `<div style="text-align:center;font-size:10px;">Caja: ${cajaNum}</div>` : ''}
        <div style="border-top:1px dashed #333;margin:8px 0;"></div>
        <div style="text-align:center;font-weight:bold;font-size:10px;">ENTREGA EN ${ticketType}</div>
        <div style="border-top:1px dashed #333;margin:8px 0;"></div>
        <table style="width:100%;">${items.map((i: any) => `<tr><td style="padding:2px 0;">${i.quantity}x ${i.product?.name}</td><td style="padding:2px 0;text-align:right;">$${Number(i.subtotal).toFixed(0)}</td></tr>`).join('')}</table>
        <div style="border-top:1px dashed #333;margin:8px 0;"></div>
        <table style="width:100%;"><tr style="font-weight:bold;"><td style="padding:2px 0;">TOTAL</td><td style="padding:2px 0;text-align:right;">$${subtotal.toFixed(0)}</td></tr></table>
        ${extra}
        <div style="border-top:1px dashed #333;margin:8px 0;"></div>
        <div style="text-align:center;font-size:10px;">¡Gracias por su compra!</div>
      </div><div style="page-break-after:always;"></div>`);
    };

    const cajaItems = order.items?.filter((i: any) => i.tipoEntrega === 'CAJA') || [];
    const barraItems = order.items?.filter((i: any) => i.tipoEntrega === 'BARRA') || [];
    const cocinaItems = order.items?.filter((i: any) => i.tipoEntrega === 'COCINA') || [];

    buildTicket('CAJA', cajaItems);
    buildTicket('BARRA', barraItems);
    buildTicket('COCINA', cocinaItems);

    if (tickets.length === 0) return;

    const html = `<!DOCTYPE html><html><head><style>
      @media print { body { margin: 0; } }
    </style></head><body>${tickets.join('')}</body></html>`;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = 'none';
    document.body.appendChild(iframe);

    const doc = iframe.contentDocument;
    if (doc) {
      doc.open();
      doc.write(html);
      doc.close();
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => document.body.removeChild(iframe), 2000);
    }
  };

  const getCartTotalItems = () => {
    return cart.reduce((total, item) => total + item.quantity, 0);
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] gap-4">
      {/* Products Section */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Search and Filters */}
        <div className="mb-4 space-y-3">
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400 dark:text-neutral-400" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Buscar productos... (Ctrl+F)"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input pl-10 pr-20"
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
                {search && (
                  <button
                    onClick={() => setSearch('')}
                    className="text-stone-400 hover:text-stone-600 dark:text-neutral-400 dark:text-neutral-400 dark:hover:text-stone-300"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
                <kbd className="hidden sm:inline-block rounded border border-stone-300 dark:border-neutral-700 dark:border-neutral-700 px-1.5 py-0.5 text-xs text-stone-500 dark:text-neutral-400">
                  Ctrl+F
                </kbd>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs text-stone-500 dark:text-neutral-400">Biper:</label>
              <input
                type="number"
                min="1"
                max="999"
                value={biperNumber ?? ''}
                onChange={(e) => setBiperNumber(e.target.value ? Number(e.target.value) : null)}
                placeholder="N°"
                className="input w-20"
              />
            </div>
          </div>

          {/* Category Filters */}
          <div className="flex gap-2 overflow-x-auto pb-2">
            <button
              onClick={() => {
                setSelectedCategory(null);
                setShowFavorites(false);
                setTipoFilter(null);
              }}
              className={clsx(
                'whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors',
                !selectedCategory && !showFavorites && !tipoFilter
                  ? 'bg-cubo-orange text-white'
                  : 'bg-stone-200 dark:bg-neutral-700 text-stone-700 dark:text-neutral-300 hover:bg-stone-300 dark:hover:bg-neutral-800'
              )}
            >
              Todos
            </button>
            <button
              onClick={() => {
                setShowFavorites(!showFavorites);
                setSelectedCategory(null);
                setTipoFilter(null);
              }}
              className={clsx(
                'whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors',
                showFavorites
                  ? 'bg-yellow-500 text-white'
                  : 'bg-stone-200 dark:bg-neutral-700 text-stone-700 dark:text-neutral-300 hover:bg-stone-300 dark:hover:bg-neutral-800'
              )}
            >
              ⭐ Favoritos
            </button>
            <button
              onClick={() => {
                setTipoFilter(tipoFilter === 'CAJA' ? null : 'CAJA');
                setSelectedCategory(null);
                setShowFavorites(false);
              }}
              className={clsx(
                'whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors',
                tipoFilter === 'CAJA'
                  ? 'bg-blue-500 text-white'
                  : 'bg-stone-200 dark:bg-neutral-700 text-stone-700 dark:text-neutral-300 hover:bg-stone-300 dark:hover:bg-neutral-800'
              )}
            >
              🧃 Sin Alcohol
            </button>
            <button
              onClick={() => {
                setTipoFilter(tipoFilter === 'BARRA' ? null : 'BARRA');
                setSelectedCategory(null);
                setShowFavorites(false);
              }}
              className={clsx(
                'whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors',
                tipoFilter === 'BARRA'
                  ? 'bg-purple-500 text-white'
                  : 'bg-stone-200 dark:bg-neutral-700 text-stone-700 dark:text-neutral-300 hover:bg-stone-300 dark:hover:bg-neutral-800'
              )}
            >
              🍹 Con Alcohol
            </button>
            <button
              onClick={() => {
                setTipoFilter(tipoFilter === 'COCINA' ? null : 'COCINA');
                setSelectedCategory(null);
                setShowFavorites(false);
              }}
              className={clsx(
                'whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors',
                tipoFilter === 'COCINA'
                  ? 'bg-orange-500 text-white'
                  : 'bg-stone-200 dark:bg-neutral-700 text-stone-700 dark:text-neutral-300 hover:bg-stone-300 dark:hover:bg-neutral-800'
              )}
            >
              🍔 Comidas
            </button>
          </div>
        </div>

        {/* Products Grid */}
        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="flex h-64 items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-cubo-orange border-t-transparent" />
            </div>
          ) : products.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center text-stone-500 dark:text-neutral-400">
              <ShoppingCart className="mb-4 h-12 w-12" />
              <p className="text-lg font-medium">No se encontraron productos</p>
              <p className="text-sm">Intenta con otra búsqueda o categoría</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {products.map((product: any) => (
                <button
                  key={product.id}
                  onClick={() => handleAddToCart(product)}
                  className={clsx(
                    'group relative flex flex-col items-center rounded-xl border-2 bg-white dark:bg-neutral-900 p-4 transition-all hover:shadow-lg',
                    product.trackStock && product.stock <= 0
                      ? 'border-red-200 dark:border-red-800 opacity-60'
                      : 'border-stone-200 dark:border-neutral-800 hover:border-cubo-orange'
                  )}
                  disabled={product.trackStock && product.stock <= 0}
                >
                  {product.isFavorite && (
                    <Star className="absolute right-2 top-2 h-4 w-4 fill-yellow-400 text-yellow-400" />
                  )}
                  {product.imageUrl || product.ingredient?.imageUrl ? (
                    <img
                      src={product.imageUrl || product.ingredient?.imageUrl}
                      alt={product.name}
                      className="mb-3 h-20 w-20 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="mb-3 flex h-20 w-20 items-center justify-center rounded-lg bg-gradient-to-br from-mustard-100 to-mustard-50">
                      <span className="text-3xl">
                        {product.category?.name === 'Pizzas'
                          ? '🍕'
                          : product.category?.name === 'Hamburguesas'
                          ? '🍔'
                          : product.category?.name === 'Ensaladas'
                          ? '🥗'
                          : product.category?.name === 'Bebidas'
                          ? '🥤'
                          : product.category?.name === 'Postres'
                          ? '🍰'
                          : '🍽️'}
                      </span>
                    </div>
                  )}
                  <h3 className="w-full truncate text-center text-sm font-medium text-stone-900 dark:text-neutral-50">
                    {product.name}
                  </h3>
                  <p className="mt-1 text-lg font-bold text-cubo-orange">
                    ${Number(product.price).toFixed(0)}
                  </p>
                  {product.trackStock && (
                    <p
                      className={clsx(
                        'text-xs',
                        product.stock <= 0
                          ? 'text-red-500 font-medium'
                          : product.stock <= product.lowStockAlert
                          ? 'text-yellow-600'
                          : 'text-stone-500 dark:text-neutral-400'
                      )}
                    >
                      {product.stock <= 0
                        ? 'Sin stock'
                        : `Stock: ${product.stock}`}
                    </p>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Cart Section */}
      <div className="flex w-80 flex-col rounded-xl border border-stone-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 lg:w-96">
        {/* Cart Header */}
        <div className="flex items-center justify-between border-b border-stone-200 dark:border-neutral-800 p-4">
          <div className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5 text-cubo-orange" />
            <h2 className="text-lg font-semibold text-stone-900 dark:text-neutral-50">
              Pedido
            </h2>
            {cart.length > 0 && (
              <span className="rounded-full bg-cubo-orange px-2 py-0.5 text-xs font-bold text-white">
                {getCartTotalItems()}
              </span>
            )}
          </div>
          {cart.length > 0 && (
            <button
              onClick={() => {
                if (window.confirm('¿Limpiar carrito?')) {
                  clearCart();
                }
              }}
              className="text-sm text-red-500 hover:text-red-700"
            >
              Limpiar
            </button>
          )}
        </div>

        {/* Select Mesa (opcional) */}
        <div className="border-b border-stone-200 dark:border-neutral-800 p-3">
          <label className="mb-2 block text-sm font-medium text-stone-700 dark:text-neutral-300">
            Seleccionar Mesa (opcional)
          </label>
          <div className="grid grid-cols-4 gap-2">
            {tables.slice(0, 12).map((table: any) => (
              <button
                key={table.id}
                onClick={() => setTable(table.id)}
                className={clsx(
                  'rounded-lg border-2 p-2 text-center text-sm transition-all',
                  tableId === table.id
                    ? 'border-cubo-orange bg-cubo-orange/10 text-cubo-orange'
                    : table.status === 'FREE'
                    ? 'border-green-200 dark:border-green-700 hover:border-green-400'
                    : 'border-stone-200 dark:border-neutral-800 dark:border-neutral-700 bg-stone-100 dark:bg-neutral-800  text-stone-400 dark:text-neutral-400'
                )}
                disabled={table.status !== 'FREE'}
              >
                <span className="font-bold">{table.number}</span>
                <span className="block text-xs">
                  {table.status === 'FREE' ? '🟢' : '🔴'}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Cash Register Selector */}
        <div className="border-b border-stone-200 dark:border-neutral-800 p-3">
          <label className="mb-2 block text-sm font-medium text-stone-700 dark:text-neutral-300">
            <Wallet className="mr-1 inline h-4 w-4" />
            Caja *
          </label>
          <div className="grid grid-cols-2 gap-2">
            {cashRegisters.map((cr: any) => (
              <button
                key={cr.id}
                onClick={() => setCashRegister(cr.id)}
                className={clsx(
                  'rounded-lg border-2 p-2 text-center text-sm font-medium transition-all',
                  cashRegisterId === cr.id
                    ? 'border-cubo-orange bg-cubo-orange/10 text-cubo-orange'
                    : 'border-stone-200 dark:border-neutral-700 hover:border-stone-400'
                )}
              >
                {cr.name}
                {cr.isOpen ? (
                  <span className="ml-1 text-xs text-green-500">●</span>
                ) : (
                  <span className="ml-1 text-xs text-red-500">●</span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Customer Count */}
        <div className="border-b border-stone-200 dark:border-neutral-800 p-3">
          <label className="mb-2 block text-sm font-medium text-stone-700 dark:text-neutral-300">
            Cantidad de comensales
          </label>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCustomerCount(Math.max(1, customerCount - 1))}
              className="rounded-lg bg-stone-100 dark:bg-neutral-800  p-2 hover:bg-stone-200 dark:bg-neutral-700 dark:hover:bg-neutral-800"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-12 text-center text-lg font-bold">{customerCount}</span>
            <button
              onClick={() => setCustomerCount(customerCount + 1)}
              className="rounded-lg bg-stone-100 dark:bg-neutral-800  p-2 hover:bg-stone-200 dark:bg-neutral-700 dark:hover:bg-neutral-800"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-4">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-stone-400 dark:text-neutral-400">
              <ShoppingCart className="mb-2 h-12 w-12" />
              <p className="font-medium">Carrito vacío</p>
              <p className="text-sm">Agrega productos para comenzar</p>
            </div>
          ) : (
            <div className="space-y-3">
              {cart.map((item, index) => (
                <div
                  key={index}
                  className="rounded-lg border border-stone-200 dark:border-neutral-800 p-3 transition-all hover:border-stone-300 dark:border-neutral-700 dark:hover:border-stone-500"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h4 className="font-medium text-stone-900 dark:text-neutral-50">{item.name}</h4>
                      {item.modifiers && item.modifiers.length > 0 && (
                        <p className="text-xs text-stone-500 dark:text-neutral-400">
                          {item.modifiers.map((m) => m.name).join(', ')}
                        </p>
                      )}
                      <p className="text-sm font-semibold text-cubo-orange">
                        ${item.price.toFixed(0)}
                      </p>
                    </div>
                    <button
                      onClick={() => removeFromCart(index)}
                      className="rounded p-1 text-stone-400 dark:text-neutral-400 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-500"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() =>
                          updateCartItem(index, {
                            quantity: Math.max(1, item.quantity - 1),
                          })
                        }
                        className="rounded-full bg-stone-100 dark:bg-neutral-800  p-1 hover:bg-stone-200 dark:bg-neutral-700 dark:hover:bg-neutral-800"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-8 text-center font-bold">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() =>
                          updateCartItem(index, {
                            quantity: item.quantity + 1,
                          })
                        }
                        className="rounded-full bg-stone-100 dark:bg-neutral-800  p-1 hover:bg-stone-200 dark:bg-neutral-700 dark:hover:bg-neutral-800"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    <span className="font-bold text-stone-900 dark:text-neutral-50">
                      ${(item.price * item.quantity).toFixed(0)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Notes */}
        <div className="border-t border-stone-200 dark:border-neutral-800 p-3">
          <label className="mb-1 flex items-center gap-1 text-sm font-medium text-stone-700 dark:text-neutral-300">
            <StickyNote className="h-4 w-4" />
            Notas del pedido
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="input text-sm"
            rows={2}
            placeholder="Ej: Sin cebolla, poco cocida..."
          />
        </div>

        {/* Event Selector */}
        {events.length > 0 && (
          <div className="border-t border-stone-200 dark:border-neutral-800 p-3">
            <label className="mb-2 block text-sm font-medium text-stone-700 dark:text-neutral-300">
              <Calendar className="mr-1 inline h-4 w-4" />
              Asignar a Evento
            </label>
            <SearchableSelect
              options={[{ value: '', label: 'Sin evento (venta general)' }, ...events.map((event: any) => ({ value: event.id, label: `${event.name} - ${event.venue}` }))]}
              value={eventId || ''}
              onChange={(val) => setEvent(val || null)}
              className="text-sm"
            />
            {eventId && (
              <button
                onClick={() => setEvent(null)}
                className="mt-1 text-xs text-cubo-orange hover:underline"
              >
                Quitar evento
              </button>
            )}
          </div>
        )}

        {/* Cart Footer */}
        <div className="border-t border-stone-200 dark:border-neutral-800 p-4">
          <div className="mb-4 space-y-2">
            <div className="flex justify-between text-stone-600 dark:text-neutral-400">
              <span>Subtotal ({getCartTotalItems()} items)</span>
              <span>${getSubtotal().toFixed(0)}</span>
            </div>
            <div className="flex justify-between text-lg font-bold text-stone-900 dark:text-neutral-50">
              <span>Total</span>
              <span className="text-cubo-orange">${getTotal().toFixed(0)}</span>
            </div>
          </div>
          <button
            onClick={handleOpenPayment}
            disabled={cart.length === 0 || !cashRegisterId}
            className="btn btn-primary w-full py-3 text-lg"
          >
            <CreditCard className="mr-2 h-5 w-5" />
            Cobrar - ${getTotal().toFixed(0)}
          </button>
        </div>
      </div>

      {/* Payment Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setShowPaymentModal(false)}>
          <div className="mx-4 w-full max-w-md rounded-xl bg-white dark:bg-neutral-900 p-6" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-stone-900 dark:text-neutral-50">Cobrar</h2>
              <button onClick={() => setShowPaymentModal(false)} className="text-stone-400 hover:text-stone-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-4 rounded-lg bg-stone-50 dark:bg-neutral-800 p-4 text-center">
              <p className="text-sm text-stone-500 dark:text-neutral-400">Total a cobrar</p>
              <p className="text-3xl font-bold text-cubo-orange">${getTotal().toFixed(0)}</p>
            </div>

            {/* Biper Number (shown if there's food) */}
            {cart.some((item) => {
              const cat = categories.find((c: any) => c.id === item.productId);
              return cat?.tipoEntrega === 'COCINA';
            }) && (
              <div className="mb-4">
                <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-neutral-300">
                  N° Biper (para cocina)
                </label>
                <input
                  type="number"
                  min="1"
                  max="999"
                  value={biperNumber ?? ''}
                  onChange={(e) => setBiperNumber(e.target.value ? Number(e.target.value) : null)}
                  placeholder="Ej: 42"
                  className="input w-full text-center text-lg"
                />
              </div>
            )}

            {/* Payment Methods */}
            <div className="mb-4">
              <label className="mb-2 block text-sm font-medium text-stone-700 dark:text-neutral-300">
                Medio de pago
              </label>
              <div className="grid grid-cols-2 gap-2">
                {paymentMethods.filter((pm: any) => pm.isActive).map((pm: any) => (
                  <button
                    key={pm.id}
                    onClick={() => setSelectedPaymentMethod(pm.id)}
                    className={clsx(
                      'rounded-lg border-2 p-3 text-center text-sm font-medium transition-all',
                      selectedPaymentMethod === pm.id
                        ? 'border-cubo-orange bg-cubo-orange/10 text-cubo-orange'
                        : 'border-stone-200 dark:border-neutral-700 hover:border-stone-400'
                    )}
                  >
                    {pm.name}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleCheckout}
              disabled={!selectedPaymentMethod || isProcessing}
              className="btn btn-primary w-full py-3 text-lg"
            >
              {isProcessing ? 'Procesando...' : `Cobrar $${getTotal().toFixed(0)}`}
            </button>
          </div>
        </div>
      )}

      {/* Biper Prompt Modal */}
      {showBiperPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setShowBiperPrompt(false)}>
          <div className="mx-4 w-full max-w-sm rounded-xl bg-white dark:bg-neutral-900 p-6" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-stone-900 dark:text-neutral-50">Número de Biper</h2>
              <button onClick={() => setShowBiperPrompt(false)} className="text-stone-400 hover:text-stone-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mb-4 text-sm text-stone-500 dark:text-neutral-400">
              Ingresá el número de biper para el ticket de cocina:
            </p>
            <input
              type="number"
              min="1"
              max="999"
              value={biperInput}
              onChange={(e) => setBiperInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') confirmBiper(); }}
              className="input mb-4 w-full text-center text-2xl"
              autoFocus
              placeholder="Ej: 1"
            />
            <button onClick={confirmBiper} className="btn btn-primary w-full py-3 text-lg">
              Continuar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
