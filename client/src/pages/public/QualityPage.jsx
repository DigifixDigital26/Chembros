import React from 'react';
import { ClipboardCheck } from 'lucide-react';
import { useSite } from '../../context/SiteContext.jsx';
import { useLocalizedPath } from '../../hooks/useLocalizedPath.js';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Action } from '../../components/public/CompanySections.jsx';
import '../../components/public/CompanyPages.css';

const QualityPage = () => {
  const { content } = useSite();
  const { currentLang } = useLocalizedPath();
  const qaTrans =
    content?.qualityAssurance?.translations?.[currentLang] ||
    content?.qualityAssurance?.translations?.en ||
    {};

  const headline = qaTrans.headline || 'Analytical Testing & Clear Documentation';
  const description =
    qaTrans.description ||
    'Every batch shipped by Chembros Pharma is tested under internal analytical protocols. We confirm chemical identity, purity, and lot traceability.';
  const pillars = Array.isArray(qaTrans.pillars) ? qaTrans.pillars : [];

  return (
    <div className="cb-page">
      <SeoHead
        title="Quality & Technical Capabilities | Chembros Pharma"
        description="Quality is built into how we plan, run, check and record every reaction."
      />

      <section className="cb-band">
        <div className="cb-wrap">
          <h1>Quality &amp; Technical Capabilities</h1>
          <p>Quality is built into how we plan, run, check and record every reaction.</p>
        </div>
      </section>

      <section className="cb-wrap cb-section cb-split">
        <div className="cb-copy">
          <h2 className="cb-rule">{headline}</h2>
          <p>{description}</p>
        </div>
        <img
          className="cb-photo" width="405" height="270"
          src="/design/formulation.webp"
          alt="Quality analytical testing laboratory"
        />
      </section>

      <section className="cb-wrap cb-section cb-rule-top">
        <h2 className="cb-rule">Nine Core Quality &amp; Technical Capabilities</h2>
        <div className="cb-quality-grid">
          {pillars.map((pillar) => (
            <article key={pillar.title} className="cb-quality-card">
              <div className="cb-quality-card-head">
                <ClipboardCheck size={18} />
                <h3>{pillar.title}</h3>
              </div>
              <p>{pillar.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="cb-quote">
        <div className="cb-narrow">
          <div>
            <h2>Have a Complex Synthesis Requirement?</h2>
            <p>Connect with our scientific team to discuss your next research project.</p>
          </div>
          <Action to="/request-quote">Request a Quote</Action>
        </div>
      </section>
    </div>
  );
};

export default QualityPage;
