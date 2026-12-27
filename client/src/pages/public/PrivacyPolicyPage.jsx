import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Minus } from 'lucide-react';
import { useLocalizedPath } from '../../hooks/useLocalizedPath.js';
import SeoHead from '../../components/common/SeoHead.jsx';

const PRIVACY_SECTIONS = [
  {
    id: 'what-we-collect',
    title: 'What We Collect',
    summary: 'Contact details, order and project details, and any files you attach (up to 10 MB).',
    details:
      'When you submit a contact or quotation form, we collect your name, business email, company name (if provided), product or synthesis details, required quantity, and any supporting technical files (such as PDF, Word, image, ChemDraw, MOL, or SDF files up to 10 MB) that you choose to attach.'
  },
  {
    id: 'how-we-use-it',
    title: 'How We Use It',
    summary: 'Used solely to evaluate your chemical inquiry, prepare quotations, and communicate with you.',
    details:
      'We use the information you provide only to review product availability, assess custom synthesis feasibility, issue quotations, and respond to your technical or business questions. We do not sell, rent, or trade your information, and we do not send unsolicited marketing emails.'
  },
  {
    id: 'orders-and-payments',
    title: 'Orders & Payments',
    summary: 'Quotations and supply terms are handled directly offline; no payment card data is stored on this site.',
    details:
      'This website operates on a Request a Quote model without online checkout or payment card collection. Formal quotations, purchase orders, and invoicing are handled directly through official business correspondence.'
  },
  {
    id: 'confidential-files-and-nda',
    title: 'Confidential Files & NDA',
    summary: 'Chemical structures, synthetic routes, and attached files are treated as strictly confidential.',
    details:
      'All molecular structures, CAS numbers, target specifications, and attached files are reviewed solely by authorized Chembros Pharma personnel. A mutual Non-Disclosure Agreement (NDA) is available on request—simply check the NDA option in the Request a Quote form before sharing sensitive project details.'
  },
  {
    id: 'how-we-protect-it',
    title: 'How We Protect It',
    summary: 'Stored securely with encryption and restricted access.',
    details:
      'Submitted inquiry records and attached files are stored securely with encryption and restricted access limited to authorized team members responsible for handling your request.'
  },
  {
    id: 'dpdp-rights',
    title: 'Your Rights Under the DPDP Act 2023',
    summary: 'You may request access, correction, or deletion of your submitted personal information at any time.',
    details:
      'Under the Digital Personal Data Protection Act, 2023 (DPDP Act 2023), you have the right to request access to the personal data you submitted, ask for corrections, withdraw consent, or request deletion of your inquiry records by contacting enquiry@chembrospharma.com.'
  }
];

const PrivacyPolicyPage = () => {
  const { buildPath } = useLocalizedPath();
  const [openSections, setOpenSections] = useState({ 'what-we-collect': true });

  const toggleSection = (id) => {
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <>
      <SeoHead
        title="Privacy & Confidentiality | Chembros Pharma"
        description="Privacy & Confidentiality policy for Chembros Pharma, including NDA availability and rights under the DPDP Act 2023."
      />

      {/* Header */}
      <section className="border-b border-[#D4DBE4] bg-[#F1F4F8] py-10">
        <div className="container-corporate max-w-4xl">
          <h1 className="font-display text-2xl font-bold italic text-[#1B2A41] sm:text-3xl">
            Privacy &amp; Confidentiality
          </h1>
          <div className="mt-2.5 h-[2px] w-14 bg-[#C62828]" aria-hidden="true" />
          <p className="mt-2.5 text-xs font-medium text-[#4A5565] sm:text-sm">
            Last Updated: December 27, 2026
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section className="bg-white py-10">
        <div className="container-corporate max-w-4xl space-y-6">
          {/* Mutual NDA Notice */}
          <div className="flex flex-col items-start justify-between gap-3 rounded border border-[#D4DBE4] border-l-4 border-l-[#C62828] bg-[#F1F4F8] p-4 sm:flex-row sm:items-center">
            <p className="text-sm text-[#1B2A41]">
              <strong>Mutual NDA available on request.</strong> Ask for it in the quote form.
            </p>
            <Link to={buildPath('/request-quote')} className="btn-public-navy shrink-0 px-4 py-2 text-xs">
              Request a Quote
            </Link>
          </div>

          {/* Six Expandable Sections */}
          <div className="divide-y divide-[#D4DBE4] rounded border border-[#D4DBE4] bg-white">
            {PRIVACY_SECTIONS.map((sec) => {
              const isOpen = Boolean(openSections[sec.id]);
              return (
                <div key={sec.id}>
                  <button
                    type="button"
                    onClick={() => toggleSection(sec.id)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[#F1F4F8]"
                  >
                    <div>
                      <h2 className="font-display text-sm font-bold text-[#1B2A41] sm:text-base">
                        {sec.title}
                      </h2>
                      <p className="mt-0.5 text-xs text-[#4A5565]">{sec.summary}</p>
                    </div>
                    {isOpen ? (
                      <Minus className="h-4 w-4 shrink-0 text-[#1B2A41]" />
                    ) : (
                      <Plus className="h-4 w-4 shrink-0 text-[#1B2A41]" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="border-t border-[#F1F4F8] bg-[#F1F4F8]/50 px-5 py-4 text-sm leading-relaxed text-[#4A5565]">
                      {sec.details}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <p className="text-sm text-[#4A5565]">
            Privacy questions or deletion requests:{' '}
            <a href="mailto:enquiry@chembrospharma.com" className="font-semibold text-[#1B2A41] hover:underline">
              enquiry@chembrospharma.com
            </a>
          </p>
        </div>
      </section>
    </>
  );
};

export default PrivacyPolicyPage;
