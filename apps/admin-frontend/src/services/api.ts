import axios from 'axios';

// Em produção, VITE_API_URL aponta para o backend (ex: https://vortexpay-api.onrender.com/api/v1)
// Em dev, o proxy do Vite redireciona /api para localhost:3000
const API_BASE_URL = import.meta.env.VITE_API_URL || '/api/v1';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: attach token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('pix_admin_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: handle 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('pix_admin_token');
      localStorage.removeItem('pix_admin_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authApi = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  me: () => api.get('/auth/me'),
  changePassword: (currentPassword: string, newPassword: string) =>
    api.put('/auth/change-password', { currentPassword, newPassword }),
};

// Health API
const HEALTH_BASE = import.meta.env.VITE_API_URL
  ? import.meta.env.VITE_API_URL.replace('/api/v1', '')
  : '';
export const healthApi = {
  check: () => axios.get(`${HEALTH_BASE}/health`),
};

// Clients API
export const clientsApi = {
  list: (params?: Record<string, string | number>) =>
    api.get('/clients', { params }),
  getById: (id: string) => api.get(`/clients/${id}`),
  createPF: (data: Record<string, unknown>) => api.post('/clients/pf', data),
  createPJ: (data: Record<string, unknown>) => api.post('/clients/pj', data),
  reviewKYC: (id: string, data: { decision: string; reason?: string; notes?: string }) =>
    api.post(`/clients/${id}/kyc/review`, data),
  updateStatus: (id: string, data: { status: string; reason?: string }) =>
    api.patch(`/clients/${id}/status`, data),
  getBalance: (id: string) => api.get(`/clients/${id}/balance`),
  getStatement: (id: string, params?: Record<string, string | number>) =>
    api.get(`/clients/${id}/statement`, { params }),
};

// Charges API
export const chargesApi = {
  list: (params?: Record<string, string | number>) =>
    api.get('/charges', { params }),
  getById: (id: string) => api.get(`/charges/${id}`),
  create: (data: Record<string, unknown>) => api.post('/charges', data),
  simulatePayment: (id: string) => api.post(`/charges/${id}/simulate-payment`),
};

// Payouts API
export const payoutsApi = {
  list: (params?: Record<string, string | number>) =>
    api.get('/payouts', { params }),
  getById: (id: string) => api.get(`/payouts/${id}`),
  create: (data: Record<string, unknown>) => api.post('/payouts', data),
  process: (id: string) => api.post(`/payouts/${id}/process`),
  simulateSuccess: (id: string) => api.post(`/payouts/${id}/simulate-success`),
  simulateFailure: (id: string, reason?: string) =>
    api.post(`/payouts/${id}/simulate-failure`, { reason }),
};

// Audit API
export const auditApi = {
  search: (params?: Record<string, string | number>) =>
    api.get('/audit', { params }),
  getByResource: (resourceType: string, resourceId: string) =>
    api.get(`/audit/${resourceType}/${resourceId}`),
};

// Dashboard API (aggregated stats)
export const dashboardApi = {
  getStats: () => api.get('/dashboard/stats').catch(() => ({ data: { data: null } })),
};

// Helper to format cents to BRL
export function formatBRL(cents: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(cents / 100);
}

// Helper to format date
export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Status badge colors
export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    ACTIVE: 'bg-green-100 text-green-800',
    APPROVED: 'bg-green-100 text-green-800',
    PAID: 'bg-green-100 text-green-800',
    SUCCESS: 'bg-green-100 text-green-800',
    CONFIRMED: 'bg-green-100 text-green-800',
    PENDING: 'bg-yellow-100 text-yellow-800',
    CREATED: 'bg-blue-100 text-blue-800',
    REQUESTED: 'bg-blue-100 text-blue-800',
    PROCESSING: 'bg-indigo-100 text-indigo-800',
    VALIDATED: 'bg-cyan-100 text-cyan-800',
    BLOCKED: 'bg-red-100 text-red-800',
    REJECTED: 'bg-red-100 text-red-800',
    FAILED: 'bg-red-100 text-red-800',
    CANCELLED: 'bg-gray-100 text-gray-800',
    EXPIRED: 'bg-gray-100 text-gray-800',
    SUSPENDED: 'bg-orange-100 text-orange-800',
    APPROVED_LIMITED: 'bg-lime-100 text-lime-800',
  };
  return colors[status] || 'bg-gray-100 text-gray-800';
}
