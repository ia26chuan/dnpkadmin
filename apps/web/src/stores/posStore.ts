import { create } from 'zustand';

interface CartItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  notes?: string;
  modifierOptionIds?: string[];
  modifiers?: { name: string; additionalPrice: number }[];
  tipoEntrega?: 'CAJA' | 'BARRA' | 'COCINA';
}

interface POSState {
  cart: CartItem[];
  tableId: string | null;
  biperNumber: number | null;
  cashRegisterId: string | null;
  clientId: string | null;
  customerCount: number;
  notes: string;
  eventId: string | null;

  addToCart: (item: CartItem) => void;
  removeFromCart: (index: number) => void;
  updateCartItem: (index: number, item: Partial<CartItem>) => void;
  clearCart: () => void;
  setTable: (tableId: string | null) => void;
  setBiperNumber: (n: number | null) => void;
  setCashRegister: (id: string | null) => void;
  setClient: (clientId: string | null) => void;
  setCustomerCount: (count: number) => void;
  setNotes: (notes: string) => void;
  setEvent: (eventId: string | null) => void;

  getSubtotal: () => number;
  getTotal: () => number;

  checkout: (paymentMethodId: string) => Promise<any>;
}

export const usePOSStore = create<POSState>((set, get) => ({
  cart: [],
  tableId: null,
  biperNumber: null,
  cashRegisterId: null,
  clientId: null,
  customerCount: 1,
  notes: '',
  eventId: null,

  addToCart: (item) =>
    set((state) => {
      const existingIndex = state.cart.findIndex(
        (cartItem) =>
          cartItem.productId === item.productId &&
          JSON.stringify(cartItem.modifierOptionIds) ===
            JSON.stringify(item.modifierOptionIds)
      );
      if (existingIndex >= 0) {
        const newCart = [...state.cart];
        newCart[existingIndex].quantity += item.quantity;
        return { cart: newCart };
      }
      return { cart: [...state.cart, item] };
    }),

  removeFromCart: (index) =>
    set((state) => ({
      cart: state.cart.filter((_, i) => i !== index),
    })),

  updateCartItem: (index, item) =>
    set((state) => ({
      cart: state.cart.map((cartItem, i) =>
        i === index ? { ...cartItem, ...item } : cartItem
      ),
    })),

  clearCart: () =>
    set({
      cart: [],
      tableId: null,
      biperNumber: null,
      clientId: null,
      customerCount: 1,
      notes: '',
      eventId: null,
    }),

  setTable: (tableId) => set({ tableId }),
  setBiperNumber: (biperNumber) => set({ biperNumber }),
  setCashRegister: (cashRegisterId) => set({ cashRegisterId }),
  setClient: (clientId) => set({ clientId }),
  setCustomerCount: (customerCount) => set({ customerCount }),
  setNotes: (notes) => set({ notes }),
  setEvent: (eventId) => set({ eventId }),

  getSubtotal: () => {
    const { cart } = get();
    return cart.reduce((total, item) => {
      const modifiersTotal = item.modifiers?.reduce(
        (sum, mod) => sum + mod.additionalPrice,
        0
      ) || 0;
      return total + (item.price + modifiersTotal) * item.quantity;
    }, 0);
  },

  getTotal: () => get().getSubtotal(),

  checkout: async (paymentMethodId: string) => {
    const state = get();
    if (state.cart.length === 0) throw new Error('Carrito vacío');

    const subtotal = state.getSubtotal();
    const orderData = {
      subtotal,
      total: subtotal,
      tableId: state.tableId,
      biperNumber: state.biperNumber,
      cashRegisterId: state.cashRegisterId,
      clientId: state.clientId,
      customerCount: state.customerCount,
      notes: state.notes,
      eventId: state.eventId,
      items: state.cart.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.price,
        notes: item.notes,
        modifierOptionIds: item.modifierOptionIds,
      })),
      payment: {
        amount: subtotal,
        paymentMethodId,
      },
    };

    const res = await fetch(`${(import.meta as any).env?.VITE_API_URL || 'http://localhost:3001/api'}/sales`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('token')}`,
      },
      body: JSON.stringify(orderData),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Error al procesar la venta');
    }

    const result = await res.json();
    const order = result.data;

    set({
      cart: [],
      tableId: null,
      biperNumber: null,
      clientId: null,
      customerCount: 1,
      notes: '',
      eventId: null,
    });

    return order;
  },
}));
