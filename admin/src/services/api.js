import axios from 'axios';

const normalizeApiBaseUrl = (rawUrl) => {
  const trimmed = String(rawUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed) {
    return '/api';
  }
  if (/(\/api)+$/i.test(trimmed)) {
    return trimmed.replace(/(\/api)+$/i, '/api');
  }
  return `${trimmed}/api`;
};

const resolveApiOrigin = (apiBaseUrl) => {
  if (/^https?:\/\//i.test(apiBaseUrl)) {
    try {
      return new URL(apiBaseUrl).origin;
    } catch {
      return '';
    }
  }
  return '';
};

const resolvePublicSiteUrl = () => {
  const configured =
    typeof import.meta !== 'undefined' && import.meta.env
      ? String(import.meta.env.VITE_PUBLIC_SITE_URL || '').trim().replace(/\/+$/, '')
      : '';
  if (configured) return configured;
  if (typeof window !== 'undefined') {
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      return `${window.location.protocol}//${window.location.hostname}:5173`;
    }
    if (window.location.hostname.startsWith('admin.')) {
      return `${window.location.protocol}//www.${window.location.hostname.slice('admin.'.length)}`;
    }
  }
  return 'http://localhost:5173';
};

const rawEnvApiBaseUrl =
  typeof import.meta !== 'undefined' && import.meta.env
    ? import.meta.env.VITE_API_BASE_URL || ''
    : '';

const API_BASE_URL = normalizeApiBaseUrl(rawEnvApiBaseUrl);
const API_ORIGIN = resolveApiOrigin(API_BASE_URL);
const PUBLIC_SITE_URL = resolvePublicSiteUrl();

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
    if (typeof window !== 'undefined' && error.response?.status === 401) {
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

export { API_BASE_URL, API_ORIGIN, PUBLIC_SITE_URL, normalizeApiBaseUrl };
export default api;
