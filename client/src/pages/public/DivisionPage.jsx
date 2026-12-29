import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Atom, CheckCircle2, FlaskConical, Layers, Microscope, ShieldAlert, Sparkles } from 'lucide-react';
import { DIVISIONS } from '../../data/divisionsData.js';
import { useLocalizedPath } from '../../hooks/useLocalizedPath.js';
import { resolveAssetUrl } from '../../utils/formatters.js';
import SeoHead from '../../components/common/SeoHead.jsx';
import CtaBanner from '../../components/public/CtaBanner.jsx';

const DIVISION_ICONS = {
  Layers,
  FlaskConical,
  Microscope,
  Sparkles,
  Atom
};

const DivisionPage = ({ divisionKey }) => {
  const { t } = useTranslation();
  const { currentLang, buildPath } = useLocalizedPath();

  const division = DIVISIONS.find((d) => d.key === divisionKey) || DIVISIONS[0];
  const trans = division.translations[currentLang] || division.translations.en;
  const Icon = DIVISION_ICONS[division.icon] || FlaskConical;
  const otherDivisions = DIVISIONS.filter((d) => d.key !== division.key);

  return (
    <>
      <SeoHead title={trans.title} description={trans.subtitle} />

      {/* Hero Banner */}
      <section className="border-b border-[#D4DBE4] bg-[#1B2A41] py-12 text-white sm:py-14">
        <div className="container-corporate">
          <div className="inline-flex items-center gap-2 rounded border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-[#D5DAE3]">
            <Icon className="h-3.5 w-3.5" />
            <span>{t('nav.divisions', { defaultValue: 'Specialised Chemistry Division' })}</span>
          </div>
          <h1 className="mt-3 font-display text-2xl font-bold text-white sm:text-4xl">{trans.title}</h1>
          <div className="mt-3 h-[2px] w-14 bg-[#C62828]" aria-hidden="true" />
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#D5DAE3] sm:text-base">{trans.subtitle}</p>
        </div>
      </section>

      {/* Division Overview */}
      <section className="bg-white py-14">
        <div className="container-corporate grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <h2 className="section-heading-bar font-display text-2xl font-bold text-[#1F2430]">
              {trans.capabilitiesTitle}
            </h2>
            <p className="text-sm leading-relaxed text-[#1F2430] sm:text-[15px]">{trans.overview}</p>

            {trans.disclaimer && (
              <div className="flex items-start gap-2.5 rounded border border-[#D7262E]/25 bg-[#F4F5F7] p-4 text-xs leading-relaxed text-[#5B6270] sm:text-sm">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#D7262E]" />
                <span>{trans.disclaimer}</span>
              </div>
            )}

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to={`${buildPath('/request-quote')}?service=${encodeURIComponent(division.serviceCategoryValue)}`}
                className="btn-public-navy w-full sm:w-auto"
              >
                <span>{t('nav.requestQuote')}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to={buildPath('/products')} className="btn-public-outline w-full sm:w-auto">
                {t('home.viewAllProducts')}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded border border-[#E2E5EB] bg-[#F4F5F7] p-2 shadow-subtle">
              <img
                src={resolveAssetUrl(division.image)}
                alt={trans.title}
                width={division.imageWidth}
                height={division.imageHeight}
                loading="lazy"
                decoding="async"
                className="h-64 w-full rounded object-cover sm:h-80"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Specific Capabilities Grid */}
      <section className="border-y border-[#E2E5EB] bg-[#F4F5F7] py-14">
        <div className="container-corporate">
          <div className="section-heading-bar mb-8">
            <h2 className="font-display text-2xl font-bold text-[#1F2430]">{trans.capabilitiesTitle}</h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {trans.capabilities.map((cap) => (
              <article key={cap.title} className="card-corporate p-5">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1B2A41]" />
                  <h3 className="font-display text-base font-semibold text-[#1B2A41]">{cap.title}</h3>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-[#4A5565]">{cap.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {division.key === 'custom-synthesis' && (
        <section className="border-b border-[#D4DBE4] bg-white py-12">
          <div className="container-corporate">
            <h2 className="font-display text-2xl font-bold text-[#1B2A41]">Project Execution Milestones</h2>
            <div className="mt-2 h-[2px] w-12 bg-[#C62828]" aria-hidden="true" />
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { step: '01', title: 'Feasibility & NDA', desc: 'Target review, route scouting and mutual NDA setup.' },
                { step: '02', title: 'Synthetic Execution', desc: 'Multi-step synthesis with scheduled progress updates and interim spectra.' },
                { step: '03', title: 'Purification & QC', desc: 'Prep HPLC / flash purification and HPLC, LC-MS & NMR verification.' },
                { step: '04', title: 'Final Dispatch', desc: 'Batch delivery with CoA, SDS and full analytical data package.' }
              ].map((m) => (
                <div key={m.step} className="rounded border border-[#D4DBE4] bg-[#F1F4F8] p-4">
                  <span className="text-xs font-bold text-[#1B2A41]">MILESTONE {m.step}</span>
                  <h3 className="mt-1 font-display text-sm font-semibold text-[#1B2A41]">{m.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#4A5565]">{m.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Explore Other Divisions */}
      <section className="bg-white py-12">
        <div className="container-corporate">
          <h2 className="font-display text-lg font-bold text-[#1F2430]">
            {t('pages.services.otherDivisions', { defaultValue: 'Other Specialised Divisions' })}
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {otherDivisions.map((other) => {
              const otherTrans = other.translations[currentLang] || other.translations.en;
              return (
                <Link
                  key={other.key}
                  to={buildPath(other.route)}
                  className="card-corporate flex items-center justify-between gap-3 p-4 transition-colors hover:border-[#D7262E]"
                >
                  <span className="text-sm font-semibold text-[#1F2430]">{otherTrans.shortTitle}</span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#D7262E]" />
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <CtaBanner />
    </>
  );
};

export default DivisionPage;
