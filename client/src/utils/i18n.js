import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import enTranslation from '../locales/en/translation.json';

export const SUPPORTED_LANGUAGES = ['en', 'fr', 'zh'];
export const LANG_STORAGE_KEY = 'chembros_lang';

const localeLoaders = {
  fr: () => import('../locales/fr/translation.json'),
  zh: () => import('../locales/zh/translation.json')
};

const lazyLocaleBackend = {
  type: 'backend',
  init: () => {},
  read: (language, _namespace, callback) => {
    if (language === 'en') {
      return callback(null, enTranslation);
    }
    const loader = localeLoaders[language];
    if (!loader) {
      return callback(new Error(`Unsupported language: ${language}`), null);
    }
    loader()
      .then((mod) => callback(null, mod.default || mod))
      .catch((err) => callback(err, null));
  }
};

const getInitialLanguage = () => {
  if (typeof window === 'undefined') return 'en';
  const pathSeg = window.location.pathname.split('/')[1]?.toLowerCase();
  if (SUPPORTED_LANGUAGES.includes(pathSeg)) {
    return pathSeg;
  }
  let saved;
  try { saved = window.localStorage.getItem(LANG_STORAGE_KEY); } catch { return 'en'; }
  if (saved && SUPPORTED_LANGUAGES.includes(saved)) {
    return saved;
  }
  return 'en';
};

i18n
  .use(lazyLocaleBackend)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: enTranslation }
    },
    partialBundledLanguages: true,
    lng: getInitialLanguage(),
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false
    }
  });

i18n.on('languageChanged', (lng) => {
  if (typeof window !== 'undefined' && SUPPORTED_LANGUAGES.includes(lng)) {
    try { window.localStorage.setItem(LANG_STORAGE_KEY, lng); } catch { /* Storage disabled */ }
    document.documentElement.lang = lng === 'zh' ? 'zh-CN' : lng;
  }
});

export default i18n;
