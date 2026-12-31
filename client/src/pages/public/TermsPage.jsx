import React from 'react';
import { useTranslation } from 'react-i18next';
import { useSite } from '../../context/SiteContext.jsx';
import { useLocalizedPath } from '../../hooks/useLocalizedPath.js';
import { getLocalizedText } from '../../utils/formatters.js';
import { LEGAL_FALLBACKS } from '../../data/legalFallbacks.js';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Crumb } from '../../components/public/Overview.jsx';
import '../../components/public/CompanyPages.css';

const TermsPage = () => {
  const { t } = useTranslation();
  const { content } = useSite();
  const { currentLang } = useLocalizedPath();

  const body = getLocalizedText(
    content?.legal?.terms,
    currentLang,
    getLocalizedText(LEGAL_FALLBACKS.terms, currentLang)
  );

  const sections = body.split(/\n\s*\n/).map((part) => {
    const [heading, ...lines] = part.split('\n');
    return { heading: heading.trim(), content: lines.join('\n').trim() };
  });

  return (
    <div className="cb-page">
      <SeoHead
        title={t('pages.terms.bannerTitle', { defaultValue: 'Terms and Conditions | Chembros Pharma' })}
        description={t('pages.terms.bannerSubtitle', {
          defaultValue: 'Website usage terms, product reference information, and research-use conditions.'
        })}
      />
      <div className="design">
        <Crumb label="Terms and Conditions" />
      </div>
      <section className="cb-wrap cb-section" style={{ paddingTop: '20px' }}>
        <h1>{t('pages.terms.bannerTitle', { defaultValue: 'Terms and Conditions' })}</h1>
        <p className="mt-2 text-sm text-[#4a5565]">
          {t('pages.terms.bannerSubtitle', {
            defaultValue: 'Website usage terms, product reference information, and research-use conditions.'
          })}
        </p>

        <div className="cb-legal-card">
          {sections.map((sec) => (
            <section key={sec.heading} className="cb-legal-section">
              <h2>{sec.heading}</h2>
              <p>{sec.content}</p>
            </section>
          ))}
        </div>
      </section>
    </div>
  );
};

export default TermsPage;
