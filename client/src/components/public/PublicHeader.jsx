import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronDown, Menu, Search, X } from 'lucide-react';
import { useSite } from '../../context/SiteContext.jsx';
import { useLocalizedPath } from '../../hooks/useLocalizedPath.js';
import { getLocalizedValue, safeHref } from '../../utils/formatters.js';
import { DIVISIONS } from '../../data/divisionsData.js';
import api from '../../services/api.js';
import BrandLogo from '../common/BrandLogo.jsx';

const SEARCH_PLACEHOLDER = 'Search name, CAS or catalog no.';

const PublicHeader = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { content, categories } = useSite();
  const { currentLang, barePath, buildPath } = useLocalizedPath();

  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [divisionsOpen, setDivisionsOpen] = useState(false);
  const [productsOpen, setProductsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [quickResults, setQuickResults] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const searchRef = useRef(null);
  const banner = content?.banner;

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setDivisionsOpen(false);
    setProductsOpen(false);
  }, [barePath, currentLang]);

  useEffect(() => {
    const query = searchTerm.trim();
    if (query.length < 2) {
      setQuickResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get('/products', { params: { search: query, limit: 5 } });
        setQuickResults(data.products || []);
      } catch {
        setQuickResults([]);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setShowSuggestions(false);
    const q = searchTerm.trim();
    navigate(q ? `${buildPath('/products')}?search=${encodeURIComponent(q)}` : buildPath('/products'));
  };

  const isActive = (target) => {
    if (target === '/') return barePath === '/';
    return barePath === target || barePath.startsWith(`${target}/`);
  };

  const isDivisionActive =
    isActive('/services') ||
    isActive('/divisions') ||
    DIVISIONS.some((d) => isActive(d.legacyRoute));

  const navLinkClass = (active) =>
    `relative flex items-center gap-1 whitespace-nowrap px-2.5 py-2 text-[14px] font-medium transition-colors xl:px-3 ${
      active
        ? 'font-semibold text-[#1B2A41] after:absolute after:bottom-0 after:left-2.5 after:right-2.5 after:h-[2px] after:bg-[#C62828]'
        : 'text-[#4A5565] hover:text-[#1B2A41]'
    }`;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#D4DBE4] bg-white shadow-subtle transition-all duration-200">
      {banner?.isActive && getLocalizedValue(banner.translations, currentLang, 'text') && (
        <div className="bg-[#1B2A41] px-4 py-2 text-center text-xs font-medium text-white">
          <span>{getLocalizedValue(banner.translations, currentLang, 'text')}</span>
          {getLocalizedValue(banner.translations, currentLang, 'ctaLabel') && (
            <Link
              to={buildPath(safeHref(banner.link, { allowRelative: true, fallback: '/products' }))}
              className="ml-2 underline underline-offset-2 hover:text-[#F1F4F8]"
            >
              {getLocalizedValue(banner.translations, currentLang, 'ctaLabel')}
            </Link>
          )}
        </div>
      )}

      {/* Main White Header */}
      <div className={`container-corporate transition-all duration-200 ${scrolled ? 'py-2' : 'py-2.5 sm:py-3'}`}>
        <div className="flex items-center justify-between gap-3 lg:gap-4">
          {/* Left: Logo on white background */}
          <Link
            to={buildPath('/')}
            className="flex min-w-0 max-w-[calc(100%-3.5rem)] shrink items-center bg-white focus:outline-none sm:max-w-none lg:shrink-0"
            aria-label="Chembros Pharma Home"
          >
            <BrandLogo size="md" compact={scrolled} />
          </Link>

          {/* Center: 6 Navigation Items (Desktop) */}
          <nav className="hidden items-center lg:flex" aria-label="Main navigation">
            <ul className="flex items-center gap-0.5 xl:gap-1">
              <li>
                <Link to={buildPath('/')} className={navLinkClass(isActive('/'))}>
                  Home
                </Link>
              </li>

              {/* Divisions Dropdown */}
              <li
                className="relative"
                onMouseEnter={() => setDivisionsOpen(true)}
                onMouseLeave={() => setDivisionsOpen(false)}
              >
                <Link to={buildPath('/services')} className={navLinkClass(isDivisionActive)}>
                  <span>Divisions</span>
                  <ChevronDown className="h-3.5 w-3.5 shrink-0" />
                </Link>
                {divisionsOpen && (
                  <div className="absolute left-0 top-full z-40 w-72 rounded border border-[#D4DBE4] bg-white py-1.5 text-[#1B2A41] shadow-card">
                    <Link
                      to={buildPath('/services')}
                      className="block border-b border-[#F1F4F8] px-4 py-2 text-xs font-semibold text-[#1B2A41] hover:bg-[#F1F4F8]"
                    >
                      All Five Chemistry Divisions
                    </Link>
                    {DIVISIONS.map((div) => {
                      const divTrans = div.translations[currentLang] || div.translations.en;
                      return (
                        <Link
                          key={div.key}
                          to={buildPath(div.route)}
                          className="block px-4 py-2 text-xs font-medium text-[#4A5565] hover:bg-[#F1F4F8] hover:text-[#1B2A41]"
                        >
                          {divTrans.title}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </li>

              <li>
                <Link to={buildPath('/about')} className={navLinkClass(isActive('/about'))}>
                  About Us
                </Link>
              </li>

              <li>
                <Link
                  to={buildPath('/quality')}
                  className={navLinkClass(isActive('/quality') || isActive('/quality-capabilities'))}
                >
                  Quality
                </Link>
              </li>

              {/* Products Dropdown */}
              <li
                className="relative"
                onMouseEnter={() => setProductsOpen(true)}
                onMouseLeave={() => setProductsOpen(false)}
              >
                <Link to={buildPath('/products')} className={navLinkClass(isActive('/products'))}>
                  <span>Products</span>
                  <ChevronDown className="h-3.5 w-3.5 shrink-0" />
                </Link>
                {productsOpen && (
                  <div className="absolute left-0 top-full z-40 w-72 rounded border border-[#D4DBE4] bg-white py-1.5 text-[#1B2A41] shadow-card">
                    <Link
                      to={buildPath('/products')}
                      className="block border-b border-[#F1F4F8] px-4 py-2 text-xs font-semibold text-[#1B2A41] hover:bg-[#F1F4F8]"
                    >
                      {t('nav.allProducts', { defaultValue: 'All Products' })}
                    </Link>
                    {categories.map((cat) => (
                      <Link
                        key={cat._id}
                        to={`${buildPath('/products')}?category=${cat.slug}`}
                        className="flex items-center justify-between px-4 py-2 text-xs font-medium text-[#4A5565] hover:bg-[#F1F4F8] hover:text-[#1B2A41]"
                      >
                        <span className="truncate pr-2">{getLocalizedValue(cat.translations, currentLang, 'name')}</span>
                        {typeof cat.productCount === 'number' && (
                          <span className="text-[11px] text-[#4A5565]">{cat.productCount}</span>
                        )}
                      </Link>
                    ))}
                  </div>
                )}
              </li>

              <li>
                <Link to={buildPath('/contact')} className={navLinkClass(isActive('/contact'))}>
                  Contact
                </Link>
              </li>
            </ul>
          </nav>

          {/* Right: Search Field + Action Orange "Get a Quote" Button */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <div ref={searchRef} className="relative hidden w-48 xl:block 2xl:w-60">
              <form onSubmit={handleSearchSubmit} className="flex items-center">
                <input
                  type="text"
                  value={searchTerm}
                  onFocus={() => setShowSuggestions(true)}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setShowSuggestions(true);
                  }}
                  placeholder={SEARCH_PLACEHOLDER}
                  aria-label={SEARCH_PLACEHOLDER}
                  className="h-9 w-full rounded-l border border-r-0 border-[#D4DBE4] bg-[#F1F4F8] px-3 text-xs text-[#1B2A41] placeholder-[#4A5565] focus:border-[#1B2A41] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Search products"
                  className="inline-flex h-9 shrink-0 items-center justify-center rounded-r border border-[#1B2A41] bg-[#1B2A41] px-3 text-white transition-colors hover:bg-[#131F30]"
                >
                  <Search className="h-3.5 w-3.5" />
                </button>
              </form>
              {showSuggestions && quickResults.length > 0 && (
                <div className="absolute left-0 right-0 top-full z-50 mt-1 rounded border border-[#D4DBE4] bg-white shadow-card">
                  {quickResults.map((item) => (
                    <Link
                      key={item._id || item.id}
                      to={buildPath(`/products/${item.slug}`)}
                      onClick={() => setShowSuggestions(false)}
                      className="flex items-center justify-between border-b border-[#F1F4F8] px-3.5 py-2.5 text-xs last:border-b-0 hover:bg-[#F1F4F8]"
                    >
                      <div className="min-w-0 pr-3">
                        <p className="truncate font-semibold text-[#1B2A41]">
                          {getLocalizedValue(item.translations, currentLang, 'name')}
                        </p>
                        <p className="text-[11px] text-[#4A5565]">
                          {item.sku} {item.casNumber ? `· CAS ${item.casNumber}` : ''}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <Link
              to={buildPath('/request-quote')}
              className="btn-public-orange hidden min-h-[38px] whitespace-nowrap px-4 py-2 text-xs sm:inline-flex sm:text-sm"
            >
              Get a Quote
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded border border-[#D4DBE4] text-[#1B2A41] transition-colors hover:border-[#1B2A41] lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Collapsible Navigation */}
      {mobileMenuOpen && (
        <div className="border-t border-[#D4DBE4] bg-white px-4 py-4 lg:hidden">
          <form onSubmit={handleSearchSubmit} className="mb-4 flex items-center">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={SEARCH_PLACEHOLDER}
              aria-label={SEARCH_PLACEHOLDER}
              className="min-h-[42px] min-w-0 flex-1 rounded-l border border-r-0 border-[#D4DBE4] bg-[#F1F4F8] px-3 py-2 text-sm text-[#1B2A41] placeholder-[#4A5565] focus:border-[#1B2A41] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Search products"
              className="inline-flex min-h-[42px] shrink-0 items-center justify-center rounded-r border border-[#1B2A41] bg-[#1B2A41] px-4 py-2 text-white"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>

          <ul className="space-y-1 text-sm font-medium text-[#1B2A41]">
            {[
              { path: '/', label: 'Home', active: isActive('/') },
              { path: '/services', label: 'Divisions', active: isDivisionActive },
              { path: '/about', label: 'About Us', active: isActive('/about') },
              { path: '/quality', label: 'Quality', active: isActive('/quality') || isActive('/quality-capabilities') },
              { path: '/products', label: 'Products', active: isActive('/products') },
              { path: '/contact', label: 'Contact', active: isActive('/contact') }
            ].map((item) => (
              <li key={item.path}>
                <Link
                  to={buildPath(item.path)}
                  className={`flex min-h-[44px] items-center rounded px-3 py-2 transition-colors ${
                    item.active
                      ? 'border-l-2 border-[#C62828] bg-[#F1F4F8] font-semibold text-[#1B2A41]'
                      : 'text-[#4A5565] hover:bg-[#F1F4F8] hover:text-[#1B2A41]'
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-4 border-t border-[#D4DBE4] pt-3">
            <Link to={buildPath('/request-quote')} className="btn-public-orange min-h-[44px] w-full justify-center">
              Get a Quote
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};

export default PublicHeader;
