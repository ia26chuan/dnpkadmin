import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;

// Auth API
export const authApi = {
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
  register: (data: any) => api.post('/auth/register', data),
  me: () => api.get('/auth/me'),
};

// Products API
export const productsApi = {
  list: (params?: any) => api.get('/products', { params }),
  get: (id: string) => api.get(`/products/${id}`),
  create: (data: any) => api.post('/products', data),
  update: (id: string, data: any) => api.put(`/products/${id}`, data),
  delete: (id: string) => api.delete(`/products/${id}`),
  toggleFavorite: (id: string) => api.patch(`/products/${id}/favorite`),
  updateStock: (id: string, data: any) => api.patch(`/products/${id}/stock`, data),
};

// Categories API
export const categoriesApi = {
  list: () => api.get('/categories'),
  get: (id: string) => api.get(`/categories/${id}`),
  create: (data: any) => api.post('/categories', data),
  update: (id: string, data: any) => api.put(`/categories/${id}`, data),
  delete: (id: string) => api.delete(`/categories/${id}`),
  createSubcategory: (categoryId: string, data: any) =>
    api.post(`/categories/${categoryId}/subcategories`, data),
  deleteSubcategory: (id: string) => api.delete(`/categories/subcategories/${id}`),
};

// Orders API
export const ordersApi = {
  list: (params?: any) => api.get('/orders', { params }),
  get: (id: string) => api.get(`/orders/${id}`),
  create: (data: any) => api.post('/orders', data),
  updateStatus: (id: string, status: string) =>
    api.patch(`/orders/${id}/status`, { status }),
  updateItemStatus: (id: string, itemId: string, status: string) =>
    api.patch(`/orders/${id}/items/${itemId}/status`, { status }),
  cancel: (id: string) => api.post(`/orders/${id}/cancel`),
};

// Tables API
export const tablesApi = {
  list: () => api.get('/tables'),
  get: (id: string) => api.get(`/tables/${id}`),
  create: (data: any) => api.post('/tables', data),
  update: (id: string, data: any) => api.put(`/tables/${id}`, data),
  delete: (id: string) => api.delete(`/tables/${id}`),
  updateStatus: (id: string, status: string) =>
    api.patch(`/tables/${id}/status`, { status }),
  transferOrder: (fromTableId: string, toTableId: string) =>
    api.post('/tables/transfer', { fromTableId, toTableId }),
  getRooms: () => api.get('/tables/rooms'),
  createRoom: (data: any) => api.post('/tables/rooms', data),
};

// Payments API
export const paymentsApi = {
  getMethods: () => api.get('/payments/methods'),
  createMethod: (data: any) => api.post('/payments/methods', data),
  create: (data: any) => api.post('/payments', data),
  getOrderPayments: (orderId: string) => api.get(`/payments/order/${orderId}`),
  refund: (id: string) => api.post(`/payments/${id}/refund`),
};

// Cash Register API
export const cashRegisterApi = {
  list: () => api.get('/cash-registers'),
  open: (data: any) => api.post('/cash-registers/open', data),
  close: (data: any) => api.post('/cash-registers/close', data),
  getMovements: (cashRegisterId: string) =>
    api.get(`/cash-registers/${cashRegisterId}/movements`),
  createMovement: (data: any) => api.post('/cash-registers/movements', data),
};

// Tickets API
export const ticketsApi = {
  getBarTickets: () => api.get('/tickets/barra'),
  getKitchenTickets: () => api.get('/tickets/cocina'),
  getCashTickets: () => api.get('/tickets/caja'),
  getByQr: (token: string) => api.get(`/tickets/qr/${token}`),
  deliverItem: (itemId: string) => api.patch(`/tickets/item/${itemId}/entregar`),
  deliverByQr: (token: string) => api.patch(`/tickets/qr/${token}/entregar`),
};

// Expenses API
export const expensesApi = {
  list: (params?: any) => api.get('/expenses', { params }),
  create: (data: any) => api.post('/expenses', data),
  update: (id: string, data: any) => api.put(`/expenses/${id}`, data),
  delete: (id: string) => api.delete(`/expenses/${id}`),
  getCategories: () => api.get('/expenses/categories'),
  createCategory: (data: any) => api.post('/expenses/categories', data),
};

// Suppliers API
export const suppliersApi = {
  list: (params?: any) => api.get('/suppliers', { params }),
  get: (id: string) => api.get(`/suppliers/${id}`),
  create: (data: any) => api.post('/suppliers', data),
  update: (id: string, data: any) => api.put(`/suppliers/${id}`, data),
  delete: (id: string) => api.delete(`/suppliers/${id}`),
  createAccountEntry: (supplierId: string, data: any) =>
    api.post(`/suppliers/${supplierId}/accounts`, data),
};

// Clients API
export const clientsApi = {
  list: (params?: any) => api.get('/clients', { params }),
  get: (id: string) => api.get(`/clients/${id}`),
  create: (data: any) => api.post('/clients', data),
  update: (id: string, data: any) => api.put(`/clients/${id}`, data),
  delete: (id: string) => api.delete(`/clients/${id}`),
  createAccountEntry: (clientId: string, data: any) =>
    api.post(`/clients/${clientId}/accounts`, data),
};

// Reports API
export const reportsApi = {
  getSales: (params?: any) => api.get('/reports/sales', { params }),
  getProducts: (params?: any) => api.get('/reports/products', { params }),
  getExpenses: (params?: any) => api.get('/reports/expenses', { params }),
  getStock: () => api.get('/reports/stock'),
};

// Dashboard API
export const dashboardApi = {
  get: () => api.get('/dashboard'),
  getChart: (period?: string) =>
    api.get('/dashboard/chart', { params: { period } }),
};

// Users API
export const usersApi = {
  list: (params?: any) => api.get('/users', { params }),
  get: (id: string) => api.get(`/users/${id}`),
  create: (data: any) => api.post('/users', data),
  update: (id: string, data: any) => api.put(`/users/${id}`, data),
  delete: (id: string) => api.delete(`/users/${id}`),
  getRoles: () => api.get('/users/roles').then(r => r.data.data),
  createRole: (data: { name: string; description?: string; permissions?: any }) =>
    api.post('/users/roles', data).then(r => r.data.data),
  updateRole: (id: string, data: { name: string; description?: string; permissions?: any }) =>
    api.put(`/users/roles/${id}`, data).then(r => r.data.data),
  deleteRole: (id: string) => api.delete(`/users/roles/${id}`).then(r => r.data.data),
};

// Events API
export const eventsApi = {
  list: (params?: any) => api.get('/events', { params }),
  get: (id: string) => api.get(`/events/${id}`),
  create: (data: any) => api.post('/events', data),
  update: (id: string, data: any) => api.put(`/events/${id}`, data),
  delete: (id: string) => api.delete(`/events/${id}`),
  publish: (id: string) => api.patch(`/events/${id}/publish`),
  cancel: (id: string) => api.patch(`/events/${id}/cancel`),
  getTickets: (id: string, params?: any) => api.get(`/events/${id}/tickets`, { params }),
  createTicket: (eventId: string, data: any) => api.post(`/events/${eventId}/tickets`, data),
  checkInTicket: (ticketId: string) => api.patch(`/events/tickets/${ticketId}/checkin`),
  cancelTicket: (ticketId: string) => api.patch(`/events/tickets/${ticketId}/cancel`),
  getMetrics: (id: string) => api.get(`/events/${id}/metrics`),
  getProducts: (id: string) => api.get(`/events/${id}/products`),
  addProduct: (eventId: string, data: any) => api.post(`/events/${eventId}/products`, data),
  removeProduct: (eventId: string, productId: string) => api.delete(`/events/${eventId}/products/${productId}`),
};

export const stockApi = {
  getProducts: (params?: any) => api.get('/stock/products', { params }).then(r => r.data.data),
  updateStock: (data: any) => api.post('/stock/update', data).then(r => r.data.data),
  getMovements: (params?: any) => api.get('/stock/movements', { params }).then(r => r.data.data),
  getMetrics: (params?: any) => api.get('/stock/metrics', { params }).then(r => r.data.data),
  getInvoices: (params?: any) => api.get('/stock/invoices', { params }).then(r => r.data.data),
  createInvoice: (data: any) => api.post('/stock/invoices', data).then(r => r.data.data),
  processInvoice: (invoiceId: string) => api.post(`/stock/invoices/${invoiceId}/process`).then(r => r.data.data),
  deleteInvoice: (id: string) => api.delete(`/stock/invoices/${id}`).then(r => r.data.data),
  // Ingredients
  getIngredients: (params?: any) => api.get('/stock/ingredients', { params }).then(r => r.data.data),
  createIngredient: (data: any) => api.post('/stock/ingredients', data).then(r => r.data.data),
  updateIngredient: (id: string, data: any) => api.put(`/stock/ingredients/${id}`, data).then(r => r.data.data),
  updateIngredientStock: (data: any) => api.post('/stock/ingredients/update', data).then(r => r.data.data),
  toggleIngredientActive: (id: string) => api.patch(`/stock/ingredients/${id}/toggle`).then(r => r.data.data),
  // Products
  toggleProductActive: (id: string) => api.patch(`/stock/products/${id}/toggle`).then(r => r.data.data),
  // Recipes
  getProductRecipes: (productId: string) => api.get(`/stock/recipes/${productId}`).then(r => r.data.data),
  upsertRecipe: (data: { productId: string; ingredientId: string; quantity: number }) => api.post('/stock/recipes', data).then(r => r.data.data),
  deleteRecipeIngredient: (productId: string, ingredientId: string) => api.delete(`/stock/recipes/${productId}/${ingredientId}`).then(r => r.data.data),
};

// Upload API
export const uploadApi = {
  uploadFile: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then(r => r.data.data);
  },
  deleteFile: (filename: string) => api.delete(`/upload/${filename}`).then(r => r.data.data),
};

// Tasks API
export const tasksApi = {
  getMyTasks: () => api.get('/tasks/today').then(r => r.data.data),
  toggleTask: (id: string) => api.post(`/tasks/${id}/toggle`).then(r => r.data.data),
  getMyHistory: () => api.get('/tasks/history').then(r => r.data.data),
  getGroups: () => api.get('/tasks/groups').then(r => r.data.data),
  createGroup: (data: { name: string }) => api.post('/tasks/groups', data).then(r => r.data.data),
  updateGroup: (id: string, data: { name: string }) => api.put(`/tasks/groups/${id}`, data).then(r => r.data.data),
  deleteGroup: (id: string) => api.delete(`/tasks/groups/${id}`).then(r => r.data.data),
  getGroupTasks: (groupId: string) => api.get(`/tasks/groups/${groupId}/tasks`).then(r => r.data.data),
  createTask: (groupId: string, data: { text: string; type: string; order?: number }) =>
    api.post(`/tasks/groups/${groupId}/tasks`, data).then(r => r.data.data),
  updateTask: (id: string, data: any) => api.put(`/tasks/${id}`, data).then(r => r.data.data),
  deleteTask: (id: string) => api.delete(`/tasks/${id}`).then(r => r.data.data),
  getMonitor: () => api.get('/tasks/monitor').then(r => r.data.data),
  getMonitorByDate: (date: string) => api.get(`/tasks/monitor/${date}`).then(r => r.data.data),
  getEmployees: () => api.get('/tasks/employees').then(r => r.data.data),
  resetUserTasks: (userId: string) => api.post(`/tasks/reset/${userId}`).then(r => r.data.data),
  assignGroup: (userId: string, groupId: string) =>
    api.put(`/tasks/assign/${userId}`, { groupId }).then(r => r.data.data),
};

// Loyalty API
export const loyaltyApi = {
  getConfig: () => api.get('/loyalty/config').then(r => r.data.data),
  saveConfig: (data: { pointsPerDollar: number }) => api.post('/loyalty/config', data).then(r => r.data.data),
  getTiers: () => api.get('/loyalty/tiers').then(r => r.data.data),
  createTier: (data: any) => api.post('/loyalty/tiers', data).then(r => r.data.data),
  updateTier: (id: string, data: any) => api.put(`/loyalty/tiers/${id}`, data).then(r => r.data.data),
  deleteTier: (id: string) => api.delete(`/loyalty/tiers/${id}`).then(r => r.data.data),
  getRewards: () => api.get('/loyalty/rewards').then(r => r.data.data),
  createReward: (data: any) => api.post('/loyalty/rewards', data).then(r => r.data.data),
  updateReward: (id: string, data: any) => api.put(`/loyalty/rewards/${id}`, data).then(r => r.data.data),
  deleteReward: (id: string) => api.delete(`/loyalty/rewards/${id}`).then(r => r.data.data),
  getClientPoints: (clientId: string) => api.get(`/loyalty/clients/${clientId}/points`).then(r => r.data.data),
  addPoints: (clientId: string, data: { points: number; description?: string }) =>
    api.post(`/loyalty/clients/${clientId}/points`, data).then(r => r.data.data),
  redeemPoints: (clientId: string, rewardId: string) =>
    api.post(`/loyalty/clients/${clientId}/redeem`, { rewardId }).then(r => r.data.data),
  adjustPoints: (clientId: string, data: { points: number; description?: string }) =>
    api.post(`/loyalty/clients/${clientId}/adjust`, data).then(r => r.data.data),
  getStats: () => api.get('/loyalty/stats').then(r => r.data.data),
};

// Modules API
export const modulesApi = {
  getAll: () => api.get('/modules').then(r => r.data.data),
  getMyActive: () => api.get('/modules/my-active').then(r => r.data.data),
  getRoleModules: (roleId: string) => api.get(`/modules/role/${roleId}`).then(r => r.data.data),
  assignRoleModules: (roleId: string, moduleIds: string[]) =>
    api.post(`/modules/role/${roleId}`, { moduleIds }).then(r => r.data.data),
  toggle: (code: string) => api.post(`/modules/${code}/toggle`).then(r => r.data.data),
};
