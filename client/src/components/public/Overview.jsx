import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight, Plus, Minus } from 'lucide-react';
import { useLocalizedPath } from '../../hooks/useLocalizedPath.js';

export function Crumb({ label, parent, parents }) {
  const { buildPath } = useLocalizedPath();
  const list = Array.isArray(parents) ? parents : parent ? [parent] : [];
  return (
    <nav className="wrap crumb" aria-label="Breadcrumb">
      <Link to={buildPath('/')}>Home</Link>
      {list.map(([parentLabel, parentPath]) => (
        <React.Fragment key={parentPath + parentLabel}>
          <span aria-hidden="true">/</span>
          <Link to={buildPath(parentPath)}>{parentLabel}</Link>
        </React.Fragment>
      ))}
      <span aria-hidden="true">/</span>
      <span>{label}</span>
    </nav>
  );
}
export function Row({ to, children }) {
  const { buildPath } = useLocalizedPath();
  return (
    <Link to={buildPath(to)} className="listline">
      {children}
      <ChevronRight size={18} />
    </Link>
  );
}
export function Accordion({ rows }) {
  const [selected, setSelected] = useState(-1);
  return (
    <div className="wide">
      {rows.map(([label, body], i) => (
        <div key={label}>
          <button
            className="listline"
            aria-expanded={selected === i}
            onClick={() => setSelected(selected === i ? -1 : i)}
          >
            {label}
            {selected === i ? <Minus size={18} /> : <Plus size={18} />}
          </button>
          {selected === i && <div className="py-3">{body}</div>}
        </div>
      ))}
    </div>
  );
}
export default function Overview({
  label,
  title,
  summary,
  action,
  to,
  photo,
  heading,
  children,
  service = false,
  next,
  crumb = title
}) {
  const { buildPath, currentLang } = useLocalizedPath();
  const [width, height] = {
    synthesis: [200, 266], reactor: [198, 262], vials: [200, 265],
    cyan: [294, 148], powder: [294, 148], lab: [353, 264]
  }[photo] || [];
  return (
    <div className="design">
      <Crumb label={crumb} parent={service && ['Services', '/services']} />
      <section className="wrap section pair">
        <div className="stack">
          <span className="eyebrow">{label}</span>
          <h1>{title}</h1>
          <p>{summary}</p>
          <div className="row actions">
            <Link to={buildPath(to)} className="btn">
              {action}
              <ArrowRight size={17} />
            </Link>
            {next && (
              <Link to={buildPath('/services')} className="btn white">
                All divisions
              </Link>
            )}
          </div>
        </div>
        <img
          className={'largephoto ' + (['synthesis', 'reactor', 'vials'].includes(photo) ? 'portrait' : '')}
          src={'/design/' + photo + '.jpg'}
          width={width} height={height} alt={crumb}
        />
      </section>
      <div className="light">
        <section className="wrap section">
          <h2 className="heading">{heading}</h2>
          <div className="grid two">{children}</div>
        </section>
      </div>
      {next && (
        <div className="bar">
          <div className="wrap between">
            <b>Related service</b>
            <Link className="link" to={buildPath(next.route)}>
              {(next.translations[currentLang] || next.translations.en).title}
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
