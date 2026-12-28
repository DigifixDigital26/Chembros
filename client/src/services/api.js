import axios from 'axios';
import { API_BASE_URL, API_ORIGIN } from '../config/api.js';

let inMemoryCsrfToken = '';

export const setCsrfToken = (token = '') => {
  inMemoryCsrfToken = token || '';
};

const readCookie = (name) => {
  if (typeof document === 'undefined' || !document.cookie) return '';
  const target = `${name}=`;
  const parts = document.cookie.split(';');
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(target)) {
      try {
        return decodeURIComponent(trimmed.slice(target.length));
      } catch {
        return trimmed.slice(target.length);
      }
    }
  }
  return '';
};

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  withCredentials: true
});

api.interceptors.request.use((config) => {
  const method = (config.method || 'get').toUpperCase();
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrf = readCookie('chembros_csrf_token') || inMemoryCsrfToken;
    if (csrf) {
      config.headers['X-CSRF-Token'] = csrf;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      typeof window !== 'undefined' &&
      error.response?.status === 401 &&
      window.location.pathname.startsWith('/admin')
    ) {
      const url = error.config?.url || '';
      const isAuthFlowEndpoint =
        url.includes('/auth/login') ||
        url.includes('/auth/verify-otp') ||
        url.includes('/auth/resend-otp');
      if (!isAuthFlowEndpoint) {
        setCsrfToken('');
      }
    }
    return Promise.reject(error);
  }
);

export { API_BASE_URL, API_ORIGIN };
export default api;
