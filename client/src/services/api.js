import axios from 'axios';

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

const PRODUCTION_API_URL = 'https://chembros-1.onrender.com/api';

const normalizeApiBaseUrl = (rawUrl, isProd = false) => {
  const trimmed = String(rawUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed) {
    return isProd ? PRODUCTION_API_URL : '/api';
  }
  if (trimmed === '/api' || trimmed.endsWith('/api')) {
    return trimmed;
  }
  return `${trimmed}/api`;
};

const viteEnv = import.meta?.env || {};

export const API_BASE_URL = normalizeApiBaseUrl(
  viteEnv.VITE_API_URL || viteEnv.VITE_API_BASE_URL,
  Boolean(viteEnv.PROD)
);

export const API_ORIGIN = (() => {
  const explicitOrigin = String(viteEnv.VITE_API_ORIGIN || '').trim().replace(/\/+$/, '');
  if (explicitOrigin) return explicitOrigin;
  if (/^https?:\/\//i.test(API_BASE_URL)) {
    try {
      return new URL(API_BASE_URL).origin;
    } catch {
      return '';
    }
  }
  return '';
})();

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
    if (error.response?.status === 401 && window.location.pathname.startsWith('/admin')) {
      const isAuthEndpoint = error.config?.url?.includes('/auth/login');
      if (!isAuthEndpoint) {
        setCsrfToken('');
      }
    }
    return Promise.reject(error);
  }
);

export default api;
