import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import { useCompanyContact, useProductGroups } from '../../hooks/usePublicInfo.js';
import { useLocalizedPath } from '../../hooks/useLocalizedPath.js';
import './PublicFooter.css';

const QUICK_LINKS = [
  ['Academic Programme', '/academic-program'],
  ['Request a Quote', '/request-quote'],
  ['Quality', '/quality'],
  ['About Us', '/about'],
  ['News', '/news'],
  ['Events', '/events'],
  ['Privacy Policy', '/privacy-policy'],
  ['Terms & Conditions', '/terms']
];

const SERVICE_LINKS = [
  ['Research & Development', '/research-development'],
  ['Formulation & Product Development', '/formulation-product-development'],
  ['All Services', '/services']
];

function FooterLinks({ heading, links }) {
  const { buildPath } = useLocalizedPath();
  return (
    <nav aria-label={`Footer ${heading}`}>
      <h2>{heading}</h2>
      {links.map(([label, path]) => (
        <Link key={path} to={buildPath(path)}>
          {label}
        </Link>
      ))}
    </nav>
  );
}

export default function PublicFooter() {
  const { buildPath } = useLocalizedPath();
  const { name, email, tel, phone, address, maps } = useCompanyContact();
  const groups = useProductGroups();

  return (
    <footer className="cb-footer">
      <div className="cb-foot-inner">
        <div className="cb-foot-grid">
          <div>
            <Link to={buildPath('/')} aria-label={`${name} Home`}>
              <img src="/images/chembros-logo.svg" width="260" height="40" alt={name} />
            </Link>
            <p>Specialised research chemicals and custom formulation services.</p>
          </div>

          <FooterLinks heading="Quick Links" links={QUICK_LINKS} />
          <FooterLinks
            heading="Products"
            links={groups.map(({ name: groupName, path }) => [groupName, path])}
          />
          <FooterLinks heading="Services" links={SERVICE_LINKS} />

          <address>
            <h2>
              <Link to={buildPath('/contact')}>Contact</Link>
            </h2>
            <a href={`mailto:${email}`}>
              <Mail size={14} aria-hidden="true" />
              <span>{email}</span>
            </a>
            <a href={tel}>
              <Phone size={14} aria-hidden="true" />
              <span>{phone}</span>
            </a>
            <a href={maps} target="_blank" rel="noopener noreferrer">
              <MapPin size={14} aria-hidden="true" />
              <span>{address}</span>
            </a>
          </address>
        </div>

        <div className="cb-legal">
          <span>Copyright &copy; 2026 {name}.</span>
          <Link to={buildPath('/privacy-policy')}>Privacy Policy</Link>
          <Link to={buildPath('/terms')}>Terms &amp; Conditions</Link>
        </div>
      </div>
    </footer>
  );
}
