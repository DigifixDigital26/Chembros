import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useLocalizedPath } from '../../hooks/useLocalizedPath.js';
import { getLocalizedValue, resolveAssetUrl } from '../../utils/formatters.js';

export function CompoundSearch({ value, onChange, onSubmit }) {
  const [compactPlaceholder, setCompactPlaceholder] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width:700px)').matches
  );

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(max-width:700px)');
    const update = () => setCompactPlaceholder(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  return (
    <form className="search" onSubmit={onSubmit}>
      <Search size={19} className="shrink-0 text-[#647588]" />
      <input
        type="search"
        aria-label="Search products"
        placeholder={
          compactPlaceholder
            ? 'Name, CAS or Catalogue No.'
            : 'Search by Product Name, CAS Number or Catalogue Number'
        }
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <button type="submit" className="btn">
        <span>Search</span>
        <Search size={16} />
      </button>
    </form>
  );
}

export function Specs({ product, compact = false }) {
  return (
    <div className="wide">
      {[
        [compact ? 'Catalogue No.' : 'Catalogue No.', product.sku],
        ['CAS', product.casNumber],
        ['Formula', product.molecularFormula],
        ['Mol. weight', product.molecularWeight]
      ].map(([label, value]) => (
        <div key={label} className="specrow">
          <span>{label}</span>
          <span>{value || '—'}</span>
        </div>
      ))}
    </div>
  );
}

export default function Compound({ product }) {
  const { currentLang, buildPath } = useLocalizedPath();
  const name = getLocalizedValue(product.translations, currentLang, 'name') || product.sku;
  const src = resolveAssetUrl(product.images?.[0]?.url || '');
  const to = buildPath('/products/' + product.slug);
  return (
    <article className="card">
      <Link to={to}>
        {src ? (
          <img className="pic" width="320" height="200" loading="lazy" decoding="async" src={src} alt={name + ' structure'} />
        ) : (
          <span className="pic">{product.sku}</span>
        )}
      </Link>
      <h3>
        <Link to={to}>{name}</Link>
      </h3>
      <Specs product={product} compact />
      <Link className="btn borderAction" to={to} aria-label={'View Details for ' + name}>
        View Details
      </Link>
    </article>
  );
}
