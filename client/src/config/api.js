const viteEnv =
  typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};

const normalizeApiBaseUrl = (rawUrl) => {
  const trimmed = String(rawUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed) {
    return 'http://localhost:5000/api';
  }
  if (trimmed === '/api' || urlEndsWithApi(trimmed)) {
    return trimmed;
  }
  return `${trimmed}/api`;
};

function urlEndsWithApi(url) {
  return /\/api$/i.test(url);
}

const API_BASE_URL = normalizeApiBaseUrl(viteEnv.VITE_API_BASE_URL);

const API_ORIGIN = (() => {
  if (/^https?:\/\//i.test(API_BASE_URL)) {
    try {
      return new URL(API_BASE_URL).origin;
    } catch {
      return '';
    }
  }
  return '';
})();

const buildApiUrl = (endpoint = '') => {
  const cleanEndpoint = String(endpoint || '').replace(/^\/+/, '');
  return cleanEndpoint ? `${API_BASE_URL}/${cleanEndpoint}` : API_BASE_URL;
};

const resolveBackendAssetUrl = (url = '') => {
  if (!url) return '';
  const str = String(url).trim();
  if (/^(https?:\/\/|data:|blob:)/i.test(str)) {
    return str;
  }
  if (str.startsWith('/api/')) {
    return buildApiUrl(str.slice(5));
  }
  if (str.startsWith('api/')) {
    return buildApiUrl(str.slice(4));
  }
  const normalizedPath = str.startsWith('/') ? str : `/${str}`;
  if (normalizedPath.startsWith('/uploads/') && API_ORIGIN) {
    return `${API_ORIGIN}${normalizedPath}`;
  }
  return str;
};

export { API_BASE_URL, API_ORIGIN, buildApiUrl, resolveBackendAssetUrl };
