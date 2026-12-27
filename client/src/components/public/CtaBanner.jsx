import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useLocalizedPath } from '../../hooks/useLocalizedPath.js';

const CtaBanner = () => {
  const { buildPath } = useLocalizedPath();

  return (
    <section className="border-t border-white/10 bg-[#1B2A41] py-14 text-white">
      <div className="container-corporate flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
        <div className="max-w-2xl">
          <div className="mb-3 h-[2px] w-12 bg-[#C62828]" aria-hidden="true" />
          <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
            Have a Research or Custom Synthesis Requirement?
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#D5DAE3] sm:text-base">
            Tell us about your chemical requirements. Our team will get in touch to discuss your inquiry.
          </p>
        </div>
        <div className="flex w-full shrink-0 flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
          <Link
            to={buildPath('/request-quote')}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded bg-white px-6 py-3 text-sm font-semibold text-[#1B2A41] transition-colors hover:bg-[#F1F4F8]"
          >
            <span>Request a Quote</span>
            <ArrowRight className="h-4 w-4 text-[#1B2A41]" />
          </Link>
          <Link
            to={buildPath('/contact')}
            className="inline-flex min-h-[44px] items-center justify-center rounded border border-white/60 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-white/10"
          >
            Contact Us
          </Link>
        </div>
      </div>
    </section>
  );
};

export default CtaBanner;
