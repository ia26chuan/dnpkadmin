export interface AuthPayload {
  userId: string;
  email: string;
  businessId: string;
  roleId: string;
  role: string;
}

export interface JwtUser {
  id: string;
  email: string;
  name: string;
  businessId: string;
  roleId: string;
  role: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface PaginationQuery {
  page?: string;
  limit?: string;
  search?: string;
  orderBy?: string;
  order?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface CreateOrderItem {
  productId: string;
  quantity: number;
  unitPrice: number;
  notes?: string;
  modifierOptionIds?: string[];
}

export interface CreateOrder {
  tableId?: string;
  items: CreateOrderItem[];
  notes?: string;
  customerCount?: number;
  clientId?: string;
  label?: string;
  eventId?: string;
  discountType?: 'FIXED' | 'PERCENTAGE';
  discountValue?: number;
  biperNumber?: number;
  cashRegisterId?: string;
}

export interface CreatePayment {
  orderId: string;
  amount: number;
  paymentMethodId: string;
  reference?: string;
  notes?: string;
}

export interface CreateExpense {
  description: string;
  amount: number;
  categoryId: string;
  supplierId?: string;
  date?: string;
  dueDate?: string;
  notes?: string;
}

export interface DashboardStats {
  totalSales: number;
  totalOrders: number;
  averageTicket: number;
  salesByHour: { hour: number; total: number }[];
  salesByDay: { date: string; total: number }[];
  topProducts: { name: string; quantity: number; total: number }[];
  paymentMethods: { name: string; total: number; count: number }[];
  activeTables: number;
  pendingOrders: number;
}
