import React from 'react';
import { useSite } from '../../context/SiteContext.jsx';
import { useLocalizedPath } from '../../hooks/useLocalizedPath.js';
import { getLocalizedText } from '../../utils/formatters.js';
import { LEGAL_FALLBACKS } from '../../data/legalFallbacks.js';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Crumb } from '../../components/public/Overview.jsx';
import '../../components/public/CompanyPages.css';

const PrivacyPolicyPage = () => {
  const { content } = useSite();
  const { currentLang } = useLocalizedPath();

  const body = getLocalizedText(
    content?.legal?.privacyPolicy,
    currentLang,
    getLocalizedText(LEGAL_FALLBACKS.privacyPolicy, currentLang)
  );

  const sections = body.split(/\n\s*\n/).map((part) => {
    const [heading, ...lines] = part.split('\n');
    return { heading: heading.trim(), content: lines.join('\n').trim() };
  });

  return (
    <div className="cb-page">
      <SeoHead
        title="Privacy & Confidentiality | Chembros Pharma"
        description="How Chembros Pharma collects, stores, and protects business enquiry records and confidential structures."
      />
      <div className="design">
        <Crumb label="Privacy & Confidentiality" />
      </div>
      <section className="cb-wrap cb-section" style={{ paddingTop: '20px' }}>
        <h1>Privacy &amp; Confidentiality</h1>
        <p className="mt-2 text-sm text-[#4a5565]">
          How Chembros Pharma collects, stores, and protects business enquiry records and confidential structures.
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

export default PrivacyPolicyPage;
