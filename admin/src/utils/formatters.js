import { API_BASE_URL, API_ORIGIN, PUBLIC_SITE_URL } from '../services/api.js';

const WEBP_MIGRATED_IMAGE_BASENAMES = new Set([
  'about-lab',
  'agrochem-lab',
  'demo 1',
  'demo 2',
  'demo 3',
  'desk 2',
  'desk',
  'hero-lab',
  'medchem-lab',
  'quality-lab',
  'rd-facility',
  'scaleup-lab',
  'standards-lab',
  'synthesis-lab'
]);

const normalizeStaticImagePath = (trimmed) => {
  const match = /^\/images\/(.+)\.(jpe?g)$/i.exec(trimmed);
  if (match && WEBP_MIGRATED_IMAGE_BASENAMES.has(match[1])) {
    return `/images/${match[1]}.webp`;
  }
  return trimmed;
};

export const resolveAssetUrl = (url = '') => {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[\w+.-]+:|^\/\/|[\\\x00-\x1f]/.test(trimmed)) return '';
  const normalizedStatic = normalizeStaticImagePath(trimmed);
  if (normalizedStatic === '/api' || normalizedStatic.startsWith('/api/')) {
    const suffix = normalizedStatic.slice('/api'.length);
    return `${API_BASE_URL}${suffix}`;
  }
  if (normalizedStatic === 'api' || normalizedStatic.startsWith('api/')) {
    const suffix = normalizedStatic.slice('api'.length);
    return `${API_BASE_URL}${suffix}`;
  }
  if (normalizedStatic.startsWith('/uploads/')) {
    return API_ORIGIN ? `${API_ORIGIN}${normalizedStatic}` : normalizedStatic;
  }
  if (normalizedStatic.startsWith('uploads/')) {
    return API_ORIGIN ? `${API_ORIGIN}/${normalizedStatic}` : `/${normalizedStatic}`;
  }
  if (normalizedStatic.startsWith('/images/') && !normalizedStatic.toLowerCase().endsWith('.svg')) {
    return PUBLIC_SITE_URL ? `${PUBLIC_SITE_URL}${normalizedStatic}` : normalizedStatic;
  }
  return normalizedStatic;
};

export const formatDate = (value, lang = 'en') => {
  if (!value) return '—';
  const locale = lang === 'zh' ? 'zh-CN' : lang === 'fr' ? 'fr-FR' : 'en-US';
  return new Date(value).toLocaleDateString(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

export const formatDateTime = (value, lang = 'en') => {
  if (!value) return '—';
  const locale = lang === 'zh' ? 'zh-CN' : lang === 'fr' ? 'fr-FR' : 'en-US';
  return new Date(value).toLocaleString(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};
