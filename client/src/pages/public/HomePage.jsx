import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  Atom,
  Building2,
  ClipboardCheck,
  FileCheck2,
  FlaskConical,
  GraduationCap,
  Handshake,
  Layers,
  Microscope,
  PackageSearch,
  Search,
  ShieldCheck,
  Sparkles
} from 'lucide-react';
import api from '../../services/api.js';
import { useSite } from '../../context/SiteContext.jsx';
import { useLocalizedPath } from '../../hooks/useLocalizedPath.js';
import { getLocalizedValue, resolveAssetUrl } from '../../utils/formatters.js';
import SeoHead from '../../components/common/SeoHead.jsx';
import ProductCard from '../../components/public/ProductCard.jsx';
import CtaBanner from '../../components/public/CtaBanner.jsx';
import FormulationProductSection from '../../components/public/FormulationProductSection.jsx';

const INDUSTRIES = [
  {
    title: 'Pharmaceutical & Biotechnology R&D',
    description: 'Supporting drug discovery and process research with custom intermediates and reference compounds.',
    image: '/images/synthesis-lab.webp',
    imageWidth: 864,
    imageHeight: 1152,
    icon: Building2,
    link: '/divisions/api-intermediates'
  },
  {
    title: 'Medicinal Chemistry Teams',
    description: 'Focused heterocyclic scaffolds, building blocks and non-commercial molecules for analog synthesis.',
    image: '/images/medchem-lab.webp',
    imageWidth: 864,
    imageHeight: 1152,
    icon: FlaskConical,
    link: '/divisions/custom-synthesis'
  },
  {
    title: 'Analytical & Quality Control Labs',
    description: 'Well-characterized process impurities and degradants for HPLC/LC-MS method development and stability work.',
    image: '/images/standards-lab.webp',
    imageWidth: 864,
    imageHeight: 1152,
    icon: Microscope,
    link: '/divisions/impurity-synthesis'
  },
  {
    title: 'Academic & Research Institutes',
    description: 'Small research pack sizes with full CoA, spectra and SDS documentation for university laboratories.',
    image: '/images/rd-facility.webp',
    imageWidth: 1152,
    imageHeight: 864,
    icon: GraduationCap,
    link: '/academic-program'
  }
];

const SERVICES = [
  {
    title: 'Custom Synthesis & Contract Research',
    description: 'Molecules not available commercially, synthesized under strict confidentiality from mg to multigram scale.',
    icon: FlaskConical,
    route: '/divisions/custom-synthesis',
    serviceParam: 'Custom Synthesis & Contract Research'
  },
  {
    title: 'API & Pharmaceutical Intermediates',
    description: 'R&D quantities of advanced intermediates, key starting materials and heterocyclic building blocks.',
    icon: Layers,
    route: '/divisions/api-intermediates',
    serviceParam: 'API & Pharmaceutical Intermediates'
  },
  {
    title: 'Pharmaceutical Impurity Synthesis',
    description: 'Characterized process, degradation and related-substance impurities for analytical and stability work.',
    icon: Microscope,
    route: '/divisions/impurity-synthesis',
    serviceParam: 'Pharmaceutical Impurity Synthesis'
  },
  {
    title: 'Fluorescent Dyes & Specialty Fluorophores',
    description: 'Cyanine, BODIPY and rhodamine dyes engineered for bioimaging, probes and bioconjugation.',
    icon: Sparkles,
    route: '/divisions/fluorescent-dyes',
    serviceParam: 'Fluorescent Dyes & Specialty Fluorophores'
  },
  {
    title: 'Specialty & Fine Chemicals',
    description: 'Research-scale fine chemicals, functionalized aromatics and niche organic reagents with full data.',
    icon: Atom,
    route: '/divisions/specialty-fine-chemicals',
    serviceParam: 'Specialty & Fine Chemicals'
  }
];

const WHY_CHOOSE = [
  {
    title: 'Specialized Chemical Expertise',
    description: 'Experienced organic chemists handling multi-step synthesis, heterocycles and chiral separations.',
    icon: FlaskConical
  },
  {
    title: 'Research-Focused Solutions',
    description: 'Custom project scope from milligram reference standards to multi-hundred-gram R&D batches.',
    icon: Microscope
  },
  {
    title: 'Quality Testing and Documentation',
    description: 'Every batch is tested in-house by HPLC, LC-MS/HRMS and NMR with CoA, spectra and SDS.',
    icon: FileCheck2
  },
  {
    title: 'Technical Capabilities',
    description: 'Equipped with preparative HPLC, automated flash chromatography, chiral SFC and 1–20 L glass reactors.',
    icon: ClipboardCheck
  },
  {
    title: 'Batch Traceability',
    description: 'Unique lot numbering, controlled 2–8 °C or −20 °C storage and sealed amber vial packaging.',
    icon: ShieldCheck
  },
  {
    title: 'Reliable Business Partnerships',
    description: 'Clear milestone communication, on-time delivery tracking and mutual NDA protection.',
    icon: Handshake
  }
];

const HomePage = () => {
  const { t } = useTranslation();
  const { content } = useSite();
  const { currentLang, buildPath } = useLocalizedPath();
  const navigate = useNavigate();

  const [heroSearch, setHeroSearch] = useState('');
  const [latestProducts, setLatestProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);

  const hero = content?.hero;
  const heroImg = resolveAssetUrl(hero?.image?.url || '/images/hero-lab.webp');
  const heroHeadline = t('hero.headline');
  const heroTagline = t('hero.tagline');
  const supportingServicesRaw = t('hero.servicesList', { returnObjects: true });
  const supportingServices = Array.isArray(supportingServicesRaw) ? supportingServicesRaw : [];

  useEffect(() => {
    let active = true;
    setProductsLoading(true);
    api
      .get('/products', { params: { limit: 3, sort: 'newest' } })
      .then(({ data }) => {
        if (!active) return;
        setLatestProducts((data.products || []).slice(0, 3));
      })
      .catch(() => {
        if (active) setLatestProducts([]);
      })
      .finally(() => {
        if (active) setProductsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleHeroSearchSubmit = (e) => {
    e.preventDefault();
    const q = heroSearch.trim();
    navigate(q ? `${buildPath('/products')}?search=${encodeURIComponent(q)}` : buildPath('/products'));
  };

  return (
    <>
      <SeoHead
        title="Chembros Pharma | Research Chemicals & Custom Synthesis"
        description="Research chemicals and custom synthesis, made to order. Custom synthesis, impurity standards, API intermediates, fluorescent dyes and specialty chemicals."
      />

      {/* 1. ORIGINAL HERO SECTION */}
      <section className="relative overflow-hidden border-b border-[#E2E5EB] bg-[#1F2430]">
        <img
          src={heroImg}
          alt={heroHeadline}
          width="1344"
          height="756"
          loading="eager"
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(31,36,48,0.95) 0%, rgba(31,36,48,0.86) 55%, rgba(31,36,48,0.55) 100%)'
          }}
        />
        <div className="container-corporate relative z-10 py-14 sm:py-20 lg:py-24">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-2 rounded border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold tracking-wide text-[#FF6B70]">
              {heroTagline}
            </p>
            <h1 className="mt-4 font-display text-2xl font-bold leading-tight text-white sm:text-4xl lg:text-[42px]">
              {heroHeadline}
            </h1>
            <p className="mt-4 text-xs font-medium tracking-wide text-[#E2E5EB] sm:text-sm">
              {supportingServices.join('  |  ')}
            </p>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#D5DAE3] sm:text-base">
              {getLocalizedValue(
                hero?.translations,
                currentLang,
                'description',
                'Delivering reliable custom synthesis, research-scale API intermediates, pharmaceutical impurities, fluorescent dyes, and specialty chemicals.'
              )}
            </p>
            <div className="mt-7 flex flex-col items-stretch gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5">
              <Link to={buildPath('/request-quote')} className="btn-primary min-h-[44px] w-full px-6 py-3 sm:w-auto">
                <span>{t('nav.requestQuote')}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to={buildPath('/products')}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded border border-white/60 bg-white/10 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-white hover:text-[#1F2430] sm:w-auto"
              >
                {t('home.viewAllProducts')}
              </Link>
            </div>

            <form onSubmit={handleHeroSearchSubmit} className="mt-7 flex max-w-xl flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={heroSearch}
                onChange={(e) => setHeroSearch(e.target.value)}
                placeholder="Search name, CAS or catalog no."
                aria-label="Search name, CAS or catalog no."
                className="min-h-[44px] flex-1 rounded border border-white/25 bg-white/95 px-4 py-2.5 text-sm text-[#1B2A41] placeholder-[#4A5565] focus:border-white focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded bg-[#1B2A41] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#131F30]"
              >
                <Search className="h-4 w-4" />
                <span>{t('nav.searchButton')}</span>
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* 2. PRODUCTS */}
      <section className="bg-white py-14">
        <div className="container-corporate">
          <div className="flex flex-col justify-between gap-4 border-b border-[#D4DBE4] pb-5 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#1B2A41] sm:text-3xl">
                Explore Our Products
              </h2>
              <div className="mt-2 h-[2px] w-12 bg-[#C62828]" aria-hidden="true" />
              <p className="mt-2.5 text-sm text-[#4A5565] sm:text-base">
                Discover research chemicals, pharmaceutical intermediates and specialty chemical products.
              </p>
            </div>
            <Link
              to={buildPath('/products')}
              className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-[#1B2A41] hover:underline"
            >
              <span>View All Products</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {productsLoading ? (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((n) => (
                <div key={n} className="h-80 animate-pulse rounded border border-[#D4DBE4] bg-[#F1F4F8]" />
              ))}
            </div>
          ) : latestProducts.length > 0 ? (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {latestProducts.map((product) => (
                <ProductCard key={product._id || product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="mt-8 rounded border border-[#D4DBE4] bg-[#F1F4F8] p-8 text-center">
              <PackageSearch className="mx-auto h-8 w-8 text-[#1B2A41]" />
              <p className="mt-3 font-display text-base font-semibold text-[#1B2A41]">
                Catalog products are updated regularly
              </p>
              <p className="mt-1 text-sm text-[#4A5565]">
                Looking for a specific CAS number or custom intermediate? Request a quote directly from our synthesis team.
              </p>
              <Link to={buildPath('/request-quote')} className="btn-public-navy mt-4">
                Request a Quote
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 3. ABOUT US */}
      <section className="border-y border-[#D4DBE4] bg-[#F1F4F8] py-14">
        <div className="container-corporate grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded border border-[#D4DBE4] bg-white p-2 shadow-subtle">
              <img
                src="/images/about-lab.webp"
                alt="Chembros Pharma R&D synthesis laboratory"
                width="1280"
                height="960"
                loading="lazy"
                decoding="async"
                className="h-64 w-full rounded object-cover sm:h-80"
              />
            </div>
          </div>

          <div className="space-y-4 lg:col-span-7">
            <h2 className="font-display text-2xl font-bold text-[#1B2A41] sm:text-3xl">
              Custom chemical synthesis for pharmaceutical R&amp;D
            </h2>
            <div className="h-[2px] w-12 bg-[#C62828]" aria-hidden="true" />
            <p className="text-sm font-medium text-[#1B2A41] sm:text-base">
              Research chemicals, API intermediates and custom synthesis for R&amp;D teams worldwide.
            </p>
            <p className="text-sm leading-relaxed text-[#4A5565]">
              Our chemists specialize in multi-step organic synthesis, heterocyclic chemistry, chiral separation and
              structure confirmation—delivering compounds from milligram reference standards to multi-hundred-gram
              batches.
            </p>
            <p className="text-sm leading-relaxed text-[#4A5565]">
              Laboratories are equipped with preparative HPLC, automated flash chromatography, analytical LC-MS,
              multinuclear NMR access and 1–20 L glass reactors.
            </p>
            <div className="pt-2">
              <Link to={buildPath('/about')} className="btn-public-navy">
                <span>Learn More</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4. INDUSTRIES WE SERVE */}
      <section className="bg-white py-14">
        <div className="container-corporate">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold text-[#1B2A41] sm:text-3xl">
              Industries We Serve
            </h2>
            <div className="mt-2 h-[2px] w-12 bg-[#C62828]" aria-hidden="true" />
            <p className="mt-2.5 text-sm text-[#4A5565] sm:text-base">
              Supporting research, development and specialized chemical requirements through focused chemistry solutions.
            </p>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {INDUSTRIES.map((ind) => {
              const Icon = ind.icon;
              return (
                <Link
                  key={ind.title}
                  to={buildPath(ind.link)}
                  className="group flex flex-col overflow-hidden rounded border border-[#D4DBE4] bg-white shadow-subtle transition-shadow hover:shadow-card"
                >
                  <div className="h-36 overflow-hidden border-b border-[#D4DBE4] bg-[#F1F4F8]">
                    <img
                      src={ind.image}
                      alt={ind.title}
                      width={ind.imageWidth}
                      height={ind.imageHeight}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <div className="mb-2 inline-flex h-8 w-8 items-center justify-center rounded bg-[#F1F4F8] text-[#1B2A41]">
                      <Icon className="h-4 w-4" />
                    </div>
                    <h3 className="font-display text-sm font-semibold text-[#1B2A41] group-hover:underline">
                      {ind.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#4A5565]">{ind.description}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. OUR SERVICES */}
      <section className="border-y border-[#D4DBE4] bg-[#F1F4F8] py-14">
        <div className="container-corporate">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold text-[#1B2A41] sm:text-3xl">
              Our Chemistry Services
            </h2>
            <div className="mt-2 h-[2px] w-12 bg-[#C62828]" aria-hidden="true" />
            <p className="mt-2.5 text-sm text-[#4A5565] sm:text-base">
              Specialized chemical solutions for research, development and pharmaceutical applications.
            </p>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map((srv) => {
              const Icon = srv.icon;
              return (
                <article
                  key={srv.title}
                  className="flex flex-col rounded border border-[#D4DBE4] bg-white p-5 shadow-subtle transition-shadow hover:shadow-card"
                >
                  <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded bg-[#F1F4F8] text-[#1B2A41]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-display text-base font-semibold text-[#1B2A41]">{srv.title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-[#4A5565]">{srv.description}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-[#F1F4F8] pt-3 text-xs font-semibold">
                    <Link
                      to={buildPath(srv.route)}
                      className="inline-flex items-center gap-1 text-[#1B2A41] hover:underline"
                    >
                      <span>Learn More</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      to={`${buildPath('/request-quote')}?service=${encodeURIComponent(srv.serviceParam)}`}
                      className="text-[#4A5565] hover:text-[#1B2A41] hover:underline"
                    >
                      Request a Quote
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Separate Independent Section: Formulation & Product Development */}
      <FormulationProductSection surfaceOrder="home" />

      {/* 6. WHY CHOOSE CHEMBROS */}
      <section className="bg-white py-14">
        <div className="container-corporate">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold text-[#1B2A41] sm:text-3xl">
              Why Choose Chembros?
            </h2>
            <div className="mt-2 h-[2px] w-12 bg-[#C62828]" aria-hidden="true" />
            <p className="mt-2.5 text-sm text-[#4A5565] sm:text-base">
              Focused chemical expertise and research-oriented solutions for specialized requirements.
            </p>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {WHY_CHOOSE.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded border border-[#D4DBE4] bg-[#F1F4F8] p-5"
                >
                  <div className="flex items-center gap-3">
                    <div className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded bg-white text-[#1B2A41] shadow-subtle">
                      <Icon className="h-4 w-4" />
                    </div>
                    <h3 className="font-display text-sm font-semibold text-[#1B2A41] sm:text-base">
                      {item.title}
                    </h3>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#4A5565] sm:text-sm">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. REQUEST A QUOTE (immediately above Footer) */}
      <CtaBanner />
    </>
  );
};

export default HomePage;
