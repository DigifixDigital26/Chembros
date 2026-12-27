import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ShieldAlert } from 'lucide-react';
import { useLocalizedPath } from '../../hooks/useLocalizedPath.js';
import SeoHead from '../../components/common/SeoHead.jsx';

const QUALITY_CARDS = [
  {
    title: 'Testing',
    description: 'HPLC, LC-MS/HRMS, NMR (1H, 13C, 19F, 31P).'
  },
  {
    title: 'Documents',
    description: 'CoA, spectra and SDS with every batch.'
  },
  {
    title: 'Traceability',
    description: 'Unique lot number, 2–8 °C or −20 °C, sealed amber vials.'
  }
];

const EQUIPMENT_COL_1 = [
  'HPLC (UV/PDA/ELSD), LC-MS',
  'Multinuclear NMR',
  'Glass reactors, 1–20 L'
];

const EQUIPMENT_COL_2 = [
  'Prep HPLC, flash chromatography',
  'Chiral SFC / HPLC',
  'Karl Fischer, thermal analysis'
];

const QualityPage = () => {
  const { buildPath } = useLocalizedPath();

  return (
    <>
      <SeoHead
        title="Quality & Capabilities | Chembros Pharma"
        description="Tested batches, complete documents. Every batch is tested in house before it ships."
      />

      {/* Header */}
      <section className="border-b border-[#D4DBE4] bg-[#F1F4F8] py-12">
        <div className="container-corporate">
          <h1 className="font-display text-2xl font-bold italic text-[#1B2A41] sm:text-4xl">
            Tested batches, complete documents
          </h1>
          <div className="mt-3 h-[2px] w-16 bg-[#C62828]" aria-hidden="true" />
          <p className="mt-3 max-w-2xl text-sm text-[#4A5565] sm:text-base">
            Every batch is tested in house before it ships.
          </p>
        </div>
      </section>

      {/* Three Main Cards + Two-Column Equipment */}
      <section className="bg-white py-12">
        <div className="container-corporate space-y-8">
          <div className="grid gap-6 md:grid-cols-3">
            {QUALITY_CARDS.map((card) => (
              <article
                key={card.title}
                className="rounded border border-[#D4DBE4] bg-white p-6 shadow-subtle"
              >
                <h2 className="font-display text-lg font-bold text-[#1B2A41]">{card.title}</h2>
                <div className="mt-2 h-[2px] w-10 bg-[#C62828]" aria-hidden="true" />
                <p className="mt-3 text-sm leading-relaxed text-[#4A5565]">{card.description}</p>
              </article>
            ))}
          </div>

          {/* Equipment Two-Column List */}
          <div className="rounded border border-[#D4DBE4] bg-white p-6 shadow-subtle">
            <h2 className="font-display text-lg font-bold text-[#1B2A41]">Equipment</h2>
            <div className="mt-2 h-[2px] w-10 bg-[#C62828]" aria-hidden="true" />
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <ul className="space-y-2.5 text-sm text-[#1B2A41]">
                {EQUIPMENT_COL_1.map((item) => (
                  <li key={item} className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1B2A41]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <ul className="space-y-2.5 text-sm text-[#1B2A41]">
                {EQUIPMENT_COL_2.map((item) => (
                  <li key={item} className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1B2A41]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Single Research-Use Disclaimer */}
          <div className="flex items-start gap-3 rounded border border-[#D4DBE4] bg-[#F1F4F8] p-4 text-xs text-[#4A5565] sm:text-sm">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#1B2A41]" />
            <p>
              R&amp;D quantities only. Impurities are for research and analytical use, not certified reference materials unless stated.
            </p>
          </div>

          {/* Milestones Link + Request a Quote CTA */}
          <div className="flex flex-col items-start justify-between gap-4 rounded border border-[#D4DBE4] bg-[#F1F4F8] p-6 sm:flex-row sm:items-center">
            <Link
              to={buildPath('/divisions/custom-synthesis')}
              className="text-sm font-semibold text-[#1B2A41] hover:underline"
            >
              Running a project? Milestones are on Custom Synthesis &rsaquo;
            </Link>
            <Link to={buildPath('/request-quote')} className="btn-public-navy shrink-0">
              <span>Request a Quote</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
};

export default QualityPage;
