import React, { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import PublicHeader from '../components/public/PublicHeader.jsx';
import PublicFooter from '../components/public/PublicFooter.jsx';
import { getUrlLangPrefix } from '../hooks/useLocalizedPath.js';
import WhatsAppButton from '../components/common/WhatsappButton.jsx';
const PublicLayout = () => {
  const location = useLocation();
  const lang = getUrlLangPrefix(location.pathname);
  const { i18n } = useTranslation();

  useEffect(() => {
    if (lang && i18n.language !== lang) {
      i18n.changeLanguage(lang);
    }
  }, [lang, i18n]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-white text-[#303B46]">
      <PublicHeader />
      <main className="flex-1 min-w-0">
        <Outlet />
      </main>
      <PublicFooter />
      <WhatsAppButton/>
    </div>
  );
};

export default PublicLayout;
