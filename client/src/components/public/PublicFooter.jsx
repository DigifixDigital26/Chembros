import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import { useSite } from '../../context/SiteContext.jsx';
import { useLocalizedPath } from '../../hooks/useLocalizedPath.js';

const FooterHeading = ({ children }) => (
  <h4 className="relative border-b border-white/15 pb-2.5 font-display text-xs font-semibold uppercase tracking-wider text-white">
    <span>{children}</span>
    <span className="absolute bottom-[-1px] left-0 h-[2px] w-10 bg-[#C62828]" aria-hidden="true" />
  </h4>
);

const PublicFooter = () => {
  const { content } = useSite();
  const { buildPath } = useLocalizedPath();

  const company = content?.companyInfo || {};
  const phone = company.phone || '+91 99716 29176';
  const email = 'enquiry@chembrospharma.com';
  const cleanTel = phone.replace(/[^+\d]/g, '');

  return (
    <footer className="bg-[#1B2A41] text-[#D5DAE3]">
      {/* Brand + Three-Column Footer */}
      <div className="container-corporate py-12 lg:py-14">
        <div className="mb-10 flex flex-col justify-between gap-4 border-b border-white/15 pb-8 sm:flex-row sm:items-center">
          <div>
            <Link to={buildPath('/')} className="inline-block focus:outline-none">
              <img
                src="/images/footer logo.svg"
                alt="Chembros Pharma"
                width="626"
                height="95"
                loading="lazy"
                decoding="async"
                className="h-10 w-auto"
              />
            </Link>
            <p className="mt-2 text-xs font-medium tracking-wide text-white/90">
              Precision Chemistry · Reliable Partnerships
            </p>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-[#D5DAE3]">
            R&amp;D quantities only. Impurities are for research and analytical use, not certified reference materials unless stated.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
          {/* Column 1 – Support */}
          <div className="min-w-0">
            <FooterHeading>Support</FooterHeading>
            <ul className="mt-4 space-y-2 text-sm">
              <li>
                <Link to={buildPath('/contact')} className="inline-flex min-h-[32px] items-center text-[#D5DAE3] transition-colors hover:text-white">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to={buildPath('/request-quote')} className="inline-flex min-h-[32px] items-center text-[#D5DAE3] transition-colors hover:text-white">
                  Request a Quote
                </Link>
              </li>
              <li>
                <Link to={buildPath('/academic-program')} className="inline-flex min-h-[32px] items-center text-[#D5DAE3] transition-colors hover:text-white">
                  Academic Program
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 2 – Resources */}
          <div className="min-w-0">
            <FooterHeading>Resources</FooterHeading>
            <ul className="mt-4 space-y-2 text-sm">
              <li>
                <Link to={buildPath('/about')} className="inline-flex min-h-[32px] items-center text-[#D5DAE3] transition-colors hover:text-white">
                  Know Us
                </Link>
              </li>
              <li>
                <Link to={buildPath('/products')} className="inline-flex min-h-[32px] items-center text-[#D5DAE3] transition-colors hover:text-white">
                  Products
                </Link>
              </li>
              <li>
                <Link to={buildPath('/divisions/api-intermediates')} className="inline-flex min-h-[32px] items-center text-[#D5DAE3] transition-colors hover:text-white">
                  Divisions
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3 – Stay in Touch */}
          <div className="min-w-0">
            <FooterHeading>Stay in Touch</FooterHeading>
            <ul className="mt-4 space-y-3 text-sm">
              <li>
                <a
                  href={`tel:${cleanTel}`}
                  className="inline-flex items-center gap-2.5 text-[#D5DAE3] transition-colors hover:text-white"
                >
                  <Phone className="h-4 w-4 shrink-0 text-white/80" />
                  <span>{phone}</span>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${email}`}
                  className="inline-flex items-center gap-2.5 text-[#D5DAE3] transition-colors [overflow-wrap:anywhere] hover:text-white"
                >
                  <Mail className="h-4 w-4 shrink-0 text-white/80" />
                  <span>{email}</span>
                </a>
              </li>
              <li className="flex items-start gap-2.5 text-[#D5DAE3]">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-white/80" />
                <span>Plot No - 91/4, Sector 87, Faridabad, Haryana - 121002</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Copyright Bar */}
      <div className="border-t border-white/15 bg-[#131F30]">
        <div className="container-corporate flex flex-col items-center justify-between gap-3 py-4 text-center text-xs text-[#D5DAE3] sm:flex-row sm:text-left">
          <p>© 2026 Chembros Pharma. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <Link to={buildPath('/privacy-policy')} className="inline-flex min-h-[32px] items-center text-[#D5DAE3] transition-colors hover:text-white">
              Privacy
            </Link>
            <Link to={buildPath('/terms')} className="inline-flex min-h-[32px] items-center text-[#D5DAE3] transition-colors hover:text-white">
              Terms
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default PublicFooter;
