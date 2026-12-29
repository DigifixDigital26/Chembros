import { API_BASE_URL, API_ORIGIN } from '../services/api.js';

export const normalizeBrandString = (text) => {
  if (typeof text !== 'string') return text;
  return text
    .replace(/CHEMBROS LIFESCIENCES/g, 'CHEMBROS PHARMA')
    .replace(/Chembros Lifesciences/gi, 'Chembros Pharma');
};

export const normalizeContentBranding = (node) => {
  if (typeof node === 'string') return normalizeBrandString(node);
  if (Array.isArray(node)) return node.map(normalizeContentBranding);
  if (node && typeof node === 'object') {
    const out = {};
    for (const [key, val] of Object.entries(node)) {
      if (key === 'name' && typeof val === 'string' && val.trim().toLowerCase() === 'chembros') {
        out[key] = 'Chembros Pharma';
      } else {
        out[key] = normalizeContentBranding(val);
      }
    }
    return out;
  }
  return node;
};

export const getLocalizedValue = (translationsObj, lang = 'en', field = 'name', fallback = '') => {
  if (!translationsObj) return fallback;
  return (
    translationsObj?.[lang]?.[field] ||
    translationsObj?.en?.[field] ||
    translationsObj?.fr?.[field] ||
    translationsObj?.zh?.[field] ||
    fallback
  );
};

export const getLocalizedText = (langMap, lang = 'en', fallback = '') => {
  if (!langMap) return fallback;
  if (typeof langMap === 'string') return langMap;
  return langMap?.[lang] || langMap?.en || langMap?.fr || langMap?.zh || fallback;
};

export const safeHref = (url = '', { allowRelative = true, fallback = '#' } = {}) => {
  if (typeof url !== 'string') return fallback;
  const trimmed = url.trim();
  if (!trimmed) return fallback;
  if (allowRelative && trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return trimmed;
    }
  } catch {
    return fallback;
  }
  return fallback;
};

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
  if (/^(https?:|data:|blob:)/i.test(trimmed)) {
    return trimmed;
  }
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
