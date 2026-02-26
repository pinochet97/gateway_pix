import axios from 'axios';

// Em produção, VITE_API_URL aponta para o backend (ex: https://vortexpay-api.onrender.com/api/v1)
// Em dev, o proxy do Vite redireciona /api para localhost:3000
const API_BASE_URL = import.meta.env.VITE_API_URL || '/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 60000, // 60s timeout for Render free tier cold start
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('client_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('client_token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// Auth
export const clientLogin = (email: string, apiKey: string) =>
  api.post('/client-auth/login', { email, api_key: apiKey });

// Dashboard
export const getClientDashboard = () => api.get('/client-portal/dashboard');

// Charges
export const getMyCharges = (params?: Record<string, any>) =>
  api.get('/client-portal/charges', { params });

export const createMyCharge = (data: { amount: number; description: string; idempotency_key: string }) =>
  api.post('/client-portal/charges', data);

export const getMyChargeById = (id: string) =>
  api.get(`/client-portal/charges/${id}`);

// Payouts
export const getMyPayouts = (params?: Record<string, any>) =>
  api.get('/client-portal/payouts', { params });

export const createMyPayout = (data: { amount: number; pix_key: string; pix_key_type: string; description?: string }) =>
  api.post('/client-portal/payouts', data);

// Balance & Statement
export const getMyBalance = () => api.get('/client-portal/balance');
export const getMyStatement = (params?: Record<string, any>) =>
  api.get('/client-portal/statement', { params });

// API Keys
export const getMyApiKeys = () => api.get('/client-portal/api-keys');
export const createApiKey = (name: string) =>
  api.post('/client-portal/api-keys', { name });
export const revokeApiKey = (id: string) =>
  api.delete(`/client-portal/api-keys/${id}`);

// Webhooks
export const getMyWebhooks = () => api.get('/client-portal/webhooks');
export const createWebhook = (data: { url: string; events: string[] }) =>
  api.post('/client-portal/webhooks', data);
export const deleteWebhook = (id: string) =>
  api.delete(`/client-portal/webhooks/${id}`);

export default api;
