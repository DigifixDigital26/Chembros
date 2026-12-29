import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronRight, ChevronUp } from 'lucide-react';
import { DIVISIONS } from '../../data/divisionsData.js';
import { useLocalizedPath } from '../../hooks/useLocalizedPath.js';
import SeoHead from '../../components/common/SeoHead.jsx';
import CtaBanner from '../../components/public/CtaBanner.jsx';
import FormulationProductSection from '../../components/public/FormulationProductSection.jsx';

const ORDERED_DIVISIONS = [
  {
    key: 'custom-synthesis',
    slug: 'custom-synthesis',
    title: 'Custom Synthesis & Contract Research',
    jumpLabel: 'Custom Synthesis',
    oneLiner: 'Molecules not available commercially, made under NDA.',
    serviceCategory: 'Custom Synthesis & Contract Research',
    searchKeyword: 'Custom'
  },
  {
    key: 'api-intermediates',
    slug: 'api-intermediates',
    title: 'API & Pharmaceutical Intermediates',
    jumpLabel: 'API Intermediates',
    oneLiner: 'R&D quantities of intermediates and building blocks.',
    serviceCategory: 'API & Pharmaceutical Intermediates',
    searchKeyword: 'Intermediate'
  },
  {
    key: 'impurity-synthesis',
    slug: 'impurity-synthesis',
    title: 'Pharmaceutical Impurity Synthesis',
    jumpLabel: 'Impurities',
    oneLiner: 'Characterized impurities for method and stability work.',
    serviceCategory: 'Pharmaceutical Impurity Synthesis',
    searchKeyword: 'Impurity'
  },
  {
    key: 'fluorescent-dyes',
    slug: 'fluorescent-dyes',
    title: 'Fluorescent Dyes & Specialty Fluorophores',
    jumpLabel: 'Fluorescent Dyes',
    oneLiner: 'Cyanine, BODIPY and rhodamine dyes for imaging and assays.',
    serviceCategory: 'Fluorescent Dyes & Specialty Fluorophores',
    searchKeyword: 'Dye'
  },
  {
    key: 'specialty-fine-chemicals',
    slug: 'specialty-fine-chemicals',
    title: 'Specialty & Fine Chemicals',
    jumpLabel: 'Specialty Chemicals',
    oneLiner: 'Research-scale fine chemicals with full documentation.',
    serviceCategory: 'Specialty & Fine Chemicals',
    searchKeyword: ''
  }
];

const ServicesPage = () => {
  const { currentLang, buildPath } = useLocalizedPath();
  const [expanded, setExpanded] = useState({});

  const toggleDivision = (key) => {
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const scrollToDivision = (slug) => {
    const el = document.getElementById(slug);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <>
      <SeoHead
        title="Five Chemistry Divisions | Chembros Pharma"
        description="Explore our five chemistry divisions: Custom Synthesis, API Intermediates, Pharmaceutical Impurity Synthesis, Fluorescent Dyes and Specialty Chemicals."
      />

      {/* Top Heading + Jump Navigation */}
      <section className="border-b border-[#D4DBE4] bg-[#F1F4F8] py-10">
        <div className="container-corporate">
          <h1 className="font-display text-2xl font-bold text-[#1B2A41] sm:text-3xl">
            Five Chemistry Divisions
          </h1>
          <div className="mt-2.5 h-[2px] w-14 bg-[#C62828]" aria-hidden="true" />

          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs sm:text-sm">
            <span className="font-semibold text-[#1B2A41]">Jump to:</span>
            {ORDERED_DIVISIONS.map((div, idx) => (
              <React.Fragment key={div.key}>
                <button
                  type="button"
                  onClick={() => scrollToDivision(div.slug)}
                  className="font-medium text-[#4A5565] transition-colors hover:text-[#1B2A41] hover:underline"
                >
                  {div.jumpLabel}
                </button>
                {idx < ORDERED_DIVISIONS.length - 1 && (
                  <span className="text-[#D4DBE4]" aria-hidden="true">·</span>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </section>

      {/* Compact Five Divisions List */}
      <section className="bg-white py-10">
        <div className="container-corporate divide-y divide-[#D4DBE4] rounded border border-[#D4DBE4] bg-white">
          {ORDERED_DIVISIONS.map((item) => {
            const fullDiv = DIVISIONS.find((d) => d.key === item.key);
            const trans = fullDiv?.translations?.[currentLang] || fullDiv?.translations?.en || {};
            const capabilities = (trans.capabilities || []).slice(0, 6);
            const isOpen = Boolean(expanded[item.key]);
            const inStockLink = `${buildPath('/products')}?stockStatus=in_stock${
              item.searchKeyword ? `&search=${encodeURIComponent(item.searchKeyword)}` : ''
            }`;

            return (
              <article
                key={item.key}
                id={item.slug}
                className="scroll-mt-24 border-l-4 border-l-[#C62828] p-5 sm:p-6"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display text-lg font-bold text-[#1B2A41] sm:text-xl">
                      {item.title}
                    </h2>
                    <p className="mt-1 text-sm text-[#4A5565]">{item.oneLiner}</p>

                    <button
                      type="button"
                      onClick={() => toggleDivision(item.key)}
                      aria-expanded={isOpen}
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B2A41] hover:underline"
                    >
                      <span>Services ({capabilities.length})</span>
                      {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    </button>
                  </div>

                  <div className="flex shrink-0 flex-col items-stretch gap-2 sm:items-end">
                    <Link
                      to={`${buildPath('/request-quote')}?service=${encodeURIComponent(item.serviceCategory)}`}
                      className="btn-public-navy min-h-[38px] px-5 py-2 text-xs"
                    >
                      Request a Quote
                    </Link>
                    <Link
                      to={inStockLink}
                      className="inline-flex items-center justify-center gap-1 text-xs font-semibold text-[#1B2A41] hover:underline sm:justify-end"
                    >
                      <span>Shop in-stock</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>

                {isOpen && capabilities.length > 0 && (
                  <div className="mt-4 grid gap-3 border-t border-[#F1F4F8] pt-4 sm:grid-cols-2 lg:grid-cols-3">
                    {capabilities.map((cap) => (
                      <div key={cap.title} className="rounded border border-[#D4DBE4] bg-[#F1F4F8] p-3">
                        <h3 className="font-display text-xs font-semibold text-[#1B2A41]">{cap.title}</h3>
                        <p className="mt-1 text-xs leading-relaxed text-[#4A5565]">{cap.description}</p>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      <FormulationProductSection surfaceOrder="services" />

      <CtaBanner />
    </>
  );
};

export default ServicesPage;
