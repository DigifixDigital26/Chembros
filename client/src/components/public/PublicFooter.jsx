import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import { useCompanyContact } from '../../hooks/usePublicInfo.js';
import { useLocalizedPath } from '../../hooks/useLocalizedPath.js';
import './PublicFooter.css';

export default function PublicFooter() {
  const { buildPath } = useLocalizedPath();
  const { name, email, tel, phone, address, maps } = useCompanyContact();

  return (
    <footer className="cb-footer">
      <div className="cb-foot-inner">
        <div className="cb-foot-grid">

          <div className="cb-foot-brand">
            <Link to={buildPath('/')} aria-label={`${name} Home`}>
              <img
                src="/images/chembros-logo.svg"
                width="260" loading="lazy"
                height="40"
                alt={name}
              />
            </Link>

            <p>
              Specialised research chemicals and custom formulation services.
            </p>
          </div>

          <nav aria-label="Legal Information">
            <h2>Legal Information</h2>

            <Link to={buildPath('/privacy-policy')}>
              Privacy Policy
            </Link>

            <Link to={buildPath('/terms')}>
              Terms &amp; Conditions
            </Link>
          </nav>

          <address>
            <h2>
              <Link to={buildPath('/contact')}>
                Contact Information
              </Link>
            </h2>

            <a href={`mailto:${email}`}>
              <Mail size={14} aria-hidden="true" />
              <span>{email}</span>
            </a>

            <a href={tel}>
              <Phone size={14} aria-hidden="true" />
              <span>{phone}</span>
            </a>

            <a
              href={maps}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MapPin size={14} aria-hidden="true" />
              <span>{address}</span>
            </a>
          </address>

        </div>

        <div className="cb-legal">
          <span>Copyright &copy; 2026 {name}.</span>

          <Link to={buildPath('/privacy-policy')}>
            Privacy Policy
          </Link>

          <Link to={buildPath('/terms')}>
            Terms &amp; Conditions
          </Link>
        </div>
      </div>
    </footer>
  );
}