import React, { createContext, useContext, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getUrlLangPrefix, stripLangPrefix } from '../../hooks/useLocalizedPath.js';
import { SUPPORTED_LANGUAGES } from '../../utils/i18n.js';

export const SeoContext = createContext(null);
const aliases = {
  '/quality-capabilities': '/quality',
  '/privacy-confidentiality': '/privacy-policy'
};
for (const slug of ['api-intermediates', 'custom-synthesis', 'impurity-synthesis', 'fluorescent-dyes', 'specialty-fine-chemicals']) {
  aliases['/' + slug] = '/divisions/' + slug;
}

export default function SeoHead({
  title, description, noindex = false, ogType = 'website', ogImage, structuredData, canonicalPath
}) {
  const { pathname } = useLocation();
  const { i18n } = useTranslation();
  const capture = useContext(SeoContext);
  const origin = import.meta.env.VITE_PUBLIC_SITE_URL;
  const bare = stripLangPrefix(pathname).replace(/\/+$/, '') || '/';
  const path = canonicalPath || aliases[bare] || bare;
  const localized = (lang) => !lang || lang === 'en'
    ? origin + path : origin + '/' + lang + (path === '/' ? '' : path);
  const url = localized(getUrlLangPrefix(pathname));
  const brand = 'Chembros Pharma';
  const fullTitle = title?.includes(brand) ? title : (title ? title + ' | ' : '') + brand;
  const image = new URL(ogImage || '/design/research.webp', origin).href;
  const summary = (description || fullTitle).trim().replace(/\s+/g, ' ').slice(0, 180);
  const schema = structuredData || (path === '/' && {
    '@context': 'https://schema.org', '@type': 'Organization', name: brand, url: origin + '/',
    logo: origin + '/images/chembros-logo.svg'
  });

  useEffect(() => {
    document.documentElement.lang = i18n.language === 'zh' ? 'zh-CN' : i18n.language;
    document.head.querySelectorAll('[data-seo]').forEach((tag) => tag.remove());
  }, [i18n.language]);

  const tags = <>
    <title>{fullTitle}</title>
    <meta name="robots" content={noindex ? 'noindex, nofollow' : 'index, follow'} />
    <meta name="description" content={summary} />
    {!noindex && <>
      <link rel="canonical" href={url} />
      {SUPPORTED_LANGUAGES.map((lang) => <link key={lang} rel="alternate" hrefLang={lang} href={localized(lang)} />)}
      <link rel="alternate" hrefLang="x-default" href={localized('en')} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={summary} />
      <meta property="og:site_name" content={brand} />
      <meta property="og:type" content={ogType} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={image} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={summary} />
      <meta name="twitter:image" content={image} />
      {schema && <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: JSON.stringify({ ...schema, url: schema.url || url }).replaceAll('<', '\\u003c')
      }} />}
    </>}
  </>;
  if (capture) {
    capture(tags);
    return null;
  }
  return createPortal(tags, document.head);
}
