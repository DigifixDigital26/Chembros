import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useLocalizedPath } from '../../hooks/useLocalizedPath.js';
import SeoHead from '../../components/common/SeoHead.jsx';

export default function NotFound() {
  const { buildPath } = useLocalizedPath();
  return (
    <div className="design">
      <SeoHead title="404 · Page not found" noindex />
      <section className="wrap section" style={{ paddingBlock: '88px' }}>
        <div className="stack">
          <h1>404 · Page not found</h1>
          <Link className="btn" to={buildPath('/')}>
            <span>Home</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </div>
  );
}
