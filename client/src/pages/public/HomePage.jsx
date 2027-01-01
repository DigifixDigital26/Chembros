import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowLeft } from 'lucide-react';
import { useLocalizedPath } from '../../hooks/useLocalizedPath.js';
import { useProductGroups } from '../../hooks/usePublicInfo.js';
import api from '../../services/api.js';
import SeoHead from '../../components/common/SeoHead.jsx';
import Compound, { CompoundSearch } from '../../components/public/Compound.jsx';
import { ResearchSection, Solution } from '../../components/public/CompanySections.jsx';
import { FormulationSummary } from '../../components/public/FormulationProductSection.jsx';
import { useNews, useEvents } from '../../components/public/Publications.jsx';

const slides = [
  [
    'Research Chemicals',
    'Advancing Research Through Innovative Chemistry',
    'Discover specialised research compounds and advanced chemical solutions supporting pharmaceutical research and scientific development.',
    'Explore Products',
    'research.webp',
    '/products'
  ],
  [
    'Custom Synthesis',
    'Need a compound made to your specifications?',
    'Share your target and the quantity you need. Our chemists will review the project and discuss a delivery date.',
    'Discuss a Project',
    'balance.jpg',
    '/divisions/custom-synthesis'
  ],
  [
    'Product Development',
    'What should your formulation do?',
    'Tell us how your product should perform, smell or feel. We’ll help you turn your brief into a formulation.',
    'Explore Formulations',
    'chemists.jpg',
    '/formulation-product-development'
  ]
];

function Hero() {
  const { buildPath } = useLocalizedPath();
  const [index, setIndex] = useState(0);

  // Automatic slider: always enabled.
  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((current) => (current + 1) % slides.length);
    }, 4000);

    return () => clearInterval(timer);
  }, []);

  const [label, title, copy, action, image, path] = slides[index];

  return (
    <section className="hero" aria-label="Highlights">
      <img
        key={image}
        width={index === 0 ? 1280 : 1440}
        height={index === 0 ? 960 : 323}
        fetchpriority="high"
        className="poster"
        src={'/design/' + image}
        alt=""
      />

      <div className="shade" />

      <div className="wrap stack">
        <div className="eyebrow">{label}</div>

        <h1>{title}</h1>

        <p>{copy}</p>

        <div className="row actions">
          <Link className="btn" to={buildPath(path)}>
            <span>{action}</span>
            <ArrowRight size={17} />
          </Link>

          <Link className="btn ghost" to={buildPath('/contact')}>
            Contact Us
          </Link>
        </div>

        <div className="hero-controls-bar">
          <div className="row controls">
            <div
              className="slide-dots"
              role="tablist"
              aria-label="Hero slides"
            >
              {slides.map(([slideLabel], i) => (
                <button
                  key={slideLabel}
                  type="button"
                  role="tab"
                  aria-selected={i === index}
                  aria-label={`Slide ${i + 1}: ${slideLabel}`}
                  className={
                    'slide-dot' + (i === index ? ' active' : '')
                  }
                  onClick={() => setIndex(i)}
                />
              ))}
            </div>
          </div>

          <div className="row controls">
            <button
              type="button"
              aria-label="Previous slide"
              className="round"
              onClick={() =>
                setIndex(
                  (current) =>
                    (current + slides.length - 1) % slides.length
                )
              }
            >
              <ArrowLeft size={16} />
            </button>

            <button
              type="button"
              aria-label="Next slide"
              className="round"
              onClick={() =>
                setIndex((current) => (current + 1) % slides.length)
              }
            >
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function UpdatesCard({ title, feed, kind, emptyLabel }) {
  const { buildPath } = useLocalizedPath();
  const items = Array.isArray(feed.items) ? feed.items.slice(0, 2) : [];

  return (
    <article className="cb-update-card">
      <h3>{title}</h3>

      {items.length > 0 ? (
        <div className="cb-update-list">
          {items.map((item) => (
            <Link
              key={item.id || item.slug}
              className="cb-update-item"
              to={buildPath('/' + kind + '/' + item.slug)}
            >
              {item.title}

              {item.summary && <span>{item.summary}</span>}
            </Link>
          ))}
        </div>
      ) : (
        <p className="text-sm text-[#4a5565]">
          {!feed.path && !feed.error ? 'Loading…' : emptyLabel}
        </p>
      )}

      <Link className="cb-update-all" to={buildPath('/' + kind)}>
        <span>View All · {title}</span>
        <ArrowRight size={14} />
      </Link>
    </article>
  );
}

export default function HomePage() {
  const { buildPath } = useLocalizedPath();
  const groups = useProductGroups();

  const [search, setSearch] = useState('');
  const [products, setProducts] = useState(null);
  const [productsFailed, setProductsFailed] = useState(false);

  const navigate = useNavigate();

  const news = useNews();
  const events = useEvents();

  useEffect(() => {
    const controller = new AbortController();

    api
      .get('/products', {
        params: {
          limit: 4,
          sort: 'newest'
        },
        signal: controller.signal
      })
      .then(({ data }) => {
        if (!controller.signal.aborted) {
          setProducts((data.products || []).slice(0, 4));
          setProductsFailed(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setProducts([]);
          setProductsFailed(true);
        }
      });

    return () => controller.abort();
  }, []);

  return (
    <>
      <SeoHead
        title="Chembros Pharma | Research Chemicals & Custom Synthesis"
        description="Research chemicals and custom synthesis, made to order. Custom synthesis, impurity standards, API intermediates, fluorescent dyes and specialty chemicals."
      />

      <div className="design">
        <Hero />

        <section className="searchstrip centered">
          <div className="wrap">
            <h2>Find the Right Compound for Your Research</h2>

            <CompoundSearch
              value={search}
              onChange={setSearch}
              onSubmit={(e) => {
                e.preventDefault();

                navigate(
                  buildPath('/products') +
                    (search.trim()
                      ? '?search=' + encodeURIComponent(search.trim())
                      : '')
                );
              }}
            />
          </div>
        </section>
      </div>

      <div className="cb-page">
        <section className="cb-wrap cb-section">
          <h2 className="cb-center">
            Explore Our Product Categories
          </h2>

          <div className="cb-cards">
            {groups.map(({ name, path, dimensions, image }) => (
              <Link
                className="cb-card"
                key={path}
                to={buildPath(path)}
              >
                <img loading="lazy" decoding="async" width={dimensions[0]} height={dimensions[1]} src={image} alt="" />

                <div className="cb-card-copy">
                  <h3>{name}</h3>

                  <span>
                    Explore Products <ArrowRight size={14} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="cb-wrap cb-section cb-rule-top">
          <div className="cb-compounds cb-compounds-center">
            <h2>Explore Our Research Compounds</h2>

            <Link
              className="cb-outline-dark"
              to={buildPath('/products')}
            >
              View All Products
            </Link>
          </div>

          <div className="design">
            {productsFailed ? (
              <p role="alert">
                Unable to load compounds right now. Please try again shortly.
              </p>
            ) : !products?.length ? (
              <p role="status">
                {products
                  ? 'No research compounds available.'
                  : 'Loading compounds…'}
              </p>
            ) : (
              <div className="products grid four">
                {products.map((item) => (
                  <Compound
                    key={item._id || item.slug}
                    product={item}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="cb-wrap cb-section cb-split cb-rule-top">
          <div className="cb-copy">
            <h2>About Chembros Pharma</h2>

            <p>
              Chembros Pharma supplies specialised chemicals for
              pharmaceutical research and scientific development.
            </p>

            <p>
              Our portfolio includes drug-related research compounds,
              fluorescent dyes and dye–drug conjugates. We also
              work with clients on custom synthesis and formulation projects.
            </p>

            <Link className="cb-button" to={buildPath('/about')}>
              <span>About Us</span>
              <ArrowRight size={16} />
            </Link>
          </div>

          <img
            className="cb-photo"
            width="1200" height="900" loading="lazy" src="/images/desk 2.webp"
            alt="Rotary evaporator in the Chembros laboratory"
          />
        </section>

        <FormulationSummary overview />

        <ResearchSection overview />

        <section className="cb-wrap cb-section cb-rule-top">
          <h2>Quality &amp; Technical Documentation</h2>

          <div className="cb-doc-box">
            <Link
              className="cb-doc-link"
              to={buildPath('/contact?subject=Technical')}
            >
              <span>
                Ask about documentation for a specific product
              </span>

              <ArrowRight size={15} />
            </Link>
          </div>
        </section>

        <section className="cb-wrap cb-section cb-rule-top">
          <h2>News, Events &amp; Updates</h2>

          <div className="cb-updates-grid">
            <UpdatesCard
              title="Events"
              feed={events}
              kind="events"
              emptyLabel="Updates unavailable"
            />

            <UpdatesCard
              title="News"
              feed={news}
              kind="news"
              emptyLabel="Updates unavailable"
            />
          </div>
        </section>

        <Solution />
      </div>
    </>
  );
}