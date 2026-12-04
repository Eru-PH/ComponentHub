import axios from 'axios';

const TOKEN_STORAGE_KEY = 'componenthub_token';
const USER_STORAGE_KEY = 'componenthub_user';

const rawApiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const normalizedBaseUrl = rawApiUrl.replace(/\/+$/, '');

const api = axios.create({
  baseURL: normalizedBaseUrl,
});

api.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const requestUrl = String(error.config?.url || '');
      const isAuthAttempt =
        requestUrl.includes('/api/login') ||
        requestUrl.includes('/api/register') ||
        requestUrl.includes('/api/forgot-password');

      if (!isAuthAttempt) {
        sessionStorage.removeItem(TOKEN_STORAGE_KEY);
        sessionStorage.removeItem(USER_STORAGE_KEY);
        window.dispatchEvent(new Event('auth:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

// Registration/Login & Student Password Reset Endpoints
export const loginUser = (credentials) => api.post('/api/login', credentials);
export const registerUser = (payload) => api.post('/api/register', payload);
export const verifyStudentPasswordReset = (payload) =>
  api.post('/api/forgot-password/verify', payload);
export const resetStudentPassword = (payload) =>
  api.post('/api/forgot-password/reset', payload);

// Inventory endpoints
export const getComponents = () => api.get('/api/components');
export const addComponent = (componentData) =>
  api.post('/api/components', componentData);
export const createComponent = (componentData) =>
  api.post('/api/components', componentData);
export const addComponentStock = (id, amount) =>
  api.patch(`/api/components/${id}/stock`, { amount });
export const deleteComponent = (id) => api.delete(`/api/components/${id}`);

// Borrow & return endpoints
export const borrowComponent = (borrowData) => api.post('/api/borrow', borrowData);
export const getBorrowLogs = () => api.get('/api/borrow-logs');
export const returnComponent = (
  logId,
  return_quality = 'Good',
  return_quantity = null
) => {
  const payload = { return_quality };
  if (return_quantity !== null && return_quantity !== undefined) {
    payload.return_quantity = return_quantity;
  }
  return api.patch(`/api/return/${logId}`, payload);
};

// CSV export
export const getExportLogsUrl = () => `${api.defaults.baseURL}/api/logs/export`;
export const exportBorrowLogsCsv = () =>
  api.get('/api/logs/export', { responseType: 'blob' });

export default api;