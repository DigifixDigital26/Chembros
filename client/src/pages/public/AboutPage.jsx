import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldAlert } from 'lucide-react';
import { useLocalizedPath } from '../../hooks/useLocalizedPath.js';
import SeoHead from '../../components/common/SeoHead.jsx';

const THREE_BLOCKS = [
  {
    title: 'Expertise',
    description: 'Multi-step synthesis, heterocycles, chiral separation.'
  },
  {
    title: 'Capabilities',
    description: 'Milligram standards to multi-hundred-gram batches.'
  },
  {
    title: 'Equipment',
    description: 'Prep HPLC, flash, LC-MS and NMR.'
  }
];

const HOW_WE_WORK = [
  {
    step: '01',
    title: 'Project Discussion',
    description: 'Review target structure, purity specs, timeline and feasibility under mutual NDA.'
  },
  {
    step: '02',
    title: 'Route & Synthesis',
    description: 'Execute multi-step organic synthesis and purification with scheduled updates.'
  },
  {
    step: '03',
    title: 'Quality Verification',
    description: 'Complete HPLC, LC-MS/HRMS and NMR testing with CoA and SDS preparation.'
  },
  {
    step: '04',
    title: 'Final Delivery',
    description: 'Temperature-appropriate sealed packaging and electronic analytical data transfer.'
  }
];

const AboutPage = () => {
  const { buildPath } = useLocalizedPath();

  return (
    <>
      <SeoHead
        title="About Us | Chembros Pharma"
        description="Custom chemical synthesis for pharmaceutical R&D. Research chemicals, API intermediates and custom synthesis for R&D teams worldwide."
      />

      {/* Header Banner */}
      <section className="border-b border-[#D4DBE4] bg-[#F1F4F8] py-12">
        <div className="container-corporate">
          <h1 className="font-display text-2xl font-bold italic text-[#1B2A41] sm:text-4xl">
            Custom chemical synthesis for pharmaceutical R&amp;D
          </h1>
          <div className="mt-3 h-[2px] w-16 bg-[#C62828]" aria-hidden="true" />
          <p className="mt-3 max-w-2xl text-sm text-[#4A5565] sm:text-base">
            Research chemicals, API intermediates and custom synthesis for R&amp;D teams worldwide.
          </p>
        </div>
      </section>

      {/* Three Main Blocks */}
      <section className="bg-white py-12">
        <div className="container-corporate">
          <div className="grid gap-6 md:grid-cols-3">
            {THREE_BLOCKS.map((block) => (
              <div
                key={block.title}
                className="rounded border border-[#D4DBE4] bg-white p-6 shadow-subtle"
              >
                <h2 className="font-display text-lg font-bold text-[#1B2A41]">{block.title}</h2>
                <div className="mt-2 h-[2px] w-10 bg-[#C62828]" aria-hidden="true" />
                <p className="mt-3 text-sm leading-relaxed text-[#4A5565]">{block.description}</p>
              </div>
            ))}
          </div>

          {/* Concise How We Work + Laboratory Overview */}
          <div className="mt-12 grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded border border-[#D4DBE4] bg-[#F1F4F8] p-2">
                <img
                  src="/images/about-lab.webp"
                  alt="Chembros Pharma synthesis laboratory"
                  width="1280"
                  height="960"
                  loading="lazy"
                  decoding="async"
                  className="h-64 w-full rounded object-cover sm:h-72"
                />
              </div>
            </div>

            <div className="lg:col-span-7">
              <h2 className="font-display text-xl font-bold text-[#1B2A41] sm:text-2xl">
                How We Work
              </h2>
              <div className="mt-2 h-[2px] w-12 bg-[#C62828]" aria-hidden="true" />
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {HOW_WE_WORK.map((item) => (
                  <div key={item.step} className="rounded border border-[#D4DBE4] bg-[#F1F4F8] p-4">
                    <span className="text-xs font-bold text-[#1B2A41]">STEP {item.step}</span>
                    <h3 className="mt-1 font-display text-sm font-semibold text-[#1B2A41]">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#4A5565]">{item.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Single-line Research-Use Disclaimer */}
          <div className="mt-10 flex items-start gap-3 rounded border border-[#D4DBE4] bg-[#F1F4F8] p-4 text-xs text-[#4A5565] sm:text-sm">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#1B2A41]" />
            <p>
              R&amp;D quantities only. Impurities are for research and analytical use, not certified reference materials unless stated.
            </p>
          </div>

          {/* Call to Action */}
          <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded border border-[#D4DBE4] bg-[#F1F4F8] p-6 sm:flex-row sm:items-center">
            <h2 className="font-display text-lg font-bold text-[#1B2A41] sm:text-xl">
              Have a complex synthesis requirement?
            </h2>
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

export default AboutPage;
