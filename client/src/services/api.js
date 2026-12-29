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

const rawEnvApiBaseUrl =
  typeof import.meta !== 'undefined' && import.meta.env
    ? import.meta.env.VITE_API_BASE_URL || ''
    : '';

const API_BASE_URL = normalizeApiBaseUrl(rawEnvApiBaseUrl);
const API_ORIGIN = resolveApiOrigin(API_BASE_URL);

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  withCredentials: true
});

export { API_BASE_URL, API_ORIGIN, normalizeApiBaseUrl };
export default api;
