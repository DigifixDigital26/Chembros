import React from 'react';
import { useTranslation } from 'react-i18next';
import { useSite } from '../../context/SiteContext.jsx';
import { useLocalizedPath } from '../../hooks/useLocalizedPath.js';
import { getLocalizedText } from '../../utils/formatters.js';
import { LEGAL_FALLBACKS } from '../../data/legalFallbacks.js';
import SeoHead from '../../components/common/SeoHead.jsx';

const TermsPage = () => {
  const { t } = useTranslation();
  const { content } = useSite();
  const { currentLang } = useLocalizedPath();

  const body = getLocalizedText(
    content?.legal?.terms,
    currentLang,
    getLocalizedText(LEGAL_FALLBACKS.terms, currentLang)
  );

  return (
    <>
      <SeoHead title={t('pages.terms.bannerTitle')} description={t('pages.terms.bannerSubtitle')} />

      <section className="bg-[#1F2430] py-12 text-white">
        <div className="container-corporate">
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">{t('pages.terms.bannerTitle')}</h1>
          <p className="mt-2 max-w-2xl text-sm text-[#D5DAE3]">{t('pages.terms.bannerSubtitle')}</p>
        </div>
      </section>

      <section className="bg-[#F4F5F7] py-14">
        <div className="container-corporate max-w-4xl">
          <div className="card-corporate p-6 sm:p-8">
            <h2 className="section-heading-bar font-display text-xl font-bold text-[#1F2430]">
              {t('pages.terms.bannerTitle')}
            </h2>
            <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-[#1F2430] sm:text-base">{body}</p>
          </div>
        </div>
      </section>
    </>
  );
};

export default TermsPage;
