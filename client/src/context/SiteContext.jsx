import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../services/api.js';
import { LANG_STORAGE_KEY, SUPPORTED_LANGUAGES } from '../utils/i18n.js';
import { normalizeContentBranding } from '../utils/formatters.js';
import { SITE_CONTENT } from '../data/siteContent.js';

const SiteContext = createContext(null);
const STATIC_CONTENT = normalizeContentBranding(SITE_CONTENT);

export const SiteProvider = ({ children }) => {
  const { i18n } = useTranslation();
  const [content] = useState(STATIC_CONTENT);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchSiteData = useCallback(async () => {
    try {
      const categoriesRes = await api.get('/categories');
      setCategories(categoriesRes.data?.categories || []);

      const hasSavedPref = Boolean(localStorage.getItem(LANG_STORAGE_KEY));
      const pathSeg = window.location.pathname.split('/')[1]?.toLowerCase();
      const hasUrlLang = SUPPORTED_LANGUAGES.includes(pathSeg);
      const serverDefault = STATIC_CONTENT?.settings?.defaultLanguage;

      if (!hasSavedPref && !hasUrlLang && serverDefault && SUPPORTED_LANGUAGES.includes(serverDefault)) {
        i18n.changeLanguage(serverDefault);
      }
    } catch {
      // Categories fall back gracefully if backend is momentarily unreachable
    } finally {
      setLoading(false);
    }
  }, [i18n]);

  useEffect(() => {
    fetchSiteData();
  }, [fetchSiteData]);

  const enabledLanguages = content?.settings?.enabledLanguages?.length
    ? content.settings.enabledLanguages
    : ['en', 'fr', 'zh'];

  return (
    <SiteContext.Provider
      value={{
        content,
        categories,
        loading,
        enabledLanguages,
        refreshSiteData: fetchSiteData
      }}
    >
      {children}
    </SiteContext.Provider>
  );
};

export const useSite = () => {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error('useSite must be used inside SiteProvider');
  return ctx;
};
