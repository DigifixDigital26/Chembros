import './Navigation.css';
import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, ChevronDown, ChevronRight, Globe, Mail, Menu, Phone, Search, X } from 'lucide-react';
import { useSite } from '../../context/SiteContext.jsx';
import { useLocalizedPath } from '../../hooks/useLocalizedPath.js';
import { useCompanyContact } from '../../hooks/usePublicInfo.js';
import { getLocalizedValue, safeHref } from '../../utils/formatters.js';
import { DIVISIONS } from '../../data/divisionsData.js';
import api from '../../services/api.js';
import BrandLogo from '../common/BrandLogo.jsx';

const SEARCH_PLACEHOLDER = 'Search name, CAS or catalog no.';
const LANGUAGE_OPTIONS = [
  { code: 'en', label: 'English' },
  { code: 'fr', label: 'Français' },
  { code: 'zh', label: '中文' }
];

const PublicHeader = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { content, categories, enabledLanguages } = useSite();
  const { currentLang, barePath, buildPath, switchLanguage } = useLocalizedPath();
  const { email, phone, tel } = useCompanyContact();

  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [divisionsOpen, setDivisionsOpen] = useState(false);
  const [newsOpen, setNewsOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [productsOpen, setProductsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [quickResults, setQuickResults] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const searchRef = useRef(null);
  const banner = content?.banner;

  const availableLanguages = LANGUAGE_OPTIONS.filter((opt) => enabledLanguages.includes(opt.code));
  const currentLangLabel =
    LANGUAGE_OPTIONS.find((opt) => opt.code === currentLang)?.label || 'English';

  useEffect(() => {
    const outside = (e) => {
      if (!e.target.closest('[data-services]')) setDivisionsOpen(false);
      if (!e.target.closest('[data-news]')) setNewsOpen(false);
      if (!e.target.closest('[data-lang]')) setLangOpen(false);
      if (!e.target.closest('.site-head')) setMobileMenuOpen(false);
      if (!e.target.closest('.products-slot')) setProductsOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowSuggestions(false);
        setSearchOpen(false);
      }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setDivisionsOpen(false);
    setNewsOpen(false);
    setLangOpen(false);
    setProductsOpen(false);
    setSearchOpen(false);
  }, [barePath, currentLang]);

  useEffect(() => {
    const query = searchTerm.trim();
    if (query.length < 2) {
      setQuickResults([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get('/products', { signal: controller.signal, params: { search: query, limit: 5 } });
        setQuickResults(data.products || []);
      } catch {
        if (!controller.signal.aborted) setQuickResults([]);
      }
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [searchTerm]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    setSearchOpen(false);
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
    isActive('/research-development') ||
    isActive('/formulation-product-development') ||
    isActive('/divisions') ||
    DIVISIONS.some((d) => isActive(d.legacyRoute));

  const links = [
    ['Home', '/'],
    ['Products', '/products'],
    ['Services', '/services'],
    ['About Us', '/about'],
    ['News & Events', '/news'],
    ['Contact', '/contact']
  ];

  function navItem([label, path], mobile = false) {
    const active =
      isActive(path) ||
      (path === '/services' && isDivisionActive) ||
      (path === '/news' && isActive('/events'));
    const cls = (mobile ? 'phone-line' : 'trigger') + (active ? ' current' : '');

    if (path === '/products' && !mobile) {
      return (
        <li
          key={path}
          className="relative products-slot"
          onMouseEnter={() => {
            setDivisionsOpen(false);
            setNewsOpen(false);
            setSearchOpen(false);
            setProductsOpen(true);
          }}
          onMouseLeave={() => setProductsOpen(false)}
        >
          <Link to={buildPath('/products')} className={cls}>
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
      );
    }

    if (path === '/services') {
      return (
        <li key={path} data-services className="relative">
          <button
            type="button"
            className={cls}
            aria-expanded={divisionsOpen}
            onClick={() => {
              setSearchOpen(false);
              setProductsOpen(false);
              setNewsOpen(false);
              setDivisionsOpen((prev) => !prev);
            }}
          >
            <span>Services</span>
            <ChevronDown size={15} />
          </button>
          {divisionsOpen && (
            <div
              className="service-links"
              onClick={() => {
                setDivisionsOpen(false);
                setMobileMenuOpen(false);
              }}
            >
              <Link to={buildPath('/services')}>All Services</Link>
              {DIVISIONS.map((d) => (
                <Link key={d.key} to={buildPath(d.route)}>
                  {(d.translations[currentLang] || d.translations.en).title}
                </Link>
              ))}
              <Link to={buildPath('/research-development')}>Research &amp; Development</Link>
              <Link to={buildPath('/formulation-product-development')}>Formulation &amp; Product Development</Link>
            </div>
          )}
        </li>
      );
    }

    if (path === '/news') {
      return (
        <li key={path} data-news className="relative">
          <button
            type="button"
            className={cls}
            aria-expanded={newsOpen}
            onClick={() => {
              setSearchOpen(false);
              setProductsOpen(false);
              setDivisionsOpen(false);
              setNewsOpen((prev) => !prev);
            }}
          >
            <span>News &amp; Events</span>
            <ChevronDown size={15} />
          </button>
          {newsOpen && (
            <div
              className="service-links news-links"
              onClick={() => {
                setNewsOpen(false);
                setMobileMenuOpen(false);
              }}
            >
              <Link to={buildPath('/news')}>News</Link>
              <Link to={buildPath('/events')}>Events</Link>
            </div>
          )}
        </li>
      );
    }

    return (
      <li key={path}>
        <Link className={cls} to={buildPath(path)} onClick={() => setMobileMenuOpen(false)}>
          <span>{label}</span>
          {mobile && <ChevronRight size={18} />}
        </Link>
      </li>
    );
  }

  function escape(e) {
    if (e.key !== 'Escape') return;
    const focus = (selector) =>
      [...e.currentTarget.querySelectorAll(selector)].find((n) => n.offsetWidth)?.focus();
    if (langOpen) {
      setLangOpen(false);
      focus('[data-lang] button');
    } else if (divisionsOpen) {
      setDivisionsOpen(false);
      focus('[data-services] button');
    } else if (newsOpen) {
      setNewsOpen(false);
      focus('[data-news] button');
    } else if (searchOpen) {
      setSearchOpen(false);
      focus('[aria-label="Open product search"]');
    } else if (productsOpen) {
      setProductsOpen(false);
      focus('.products-slot>a');
    } else if (mobileMenuOpen) {
      setMobileMenuOpen(false);
      focus('[aria-label="Toggle navigation menu"]');
    }
  }

  return (
    <header className="site-head" onKeyDown={escape}>
      <div className="top-utility">
        <div className="utility-inner">
          <div className="utility-contact">
            <a href={`mailto:${email}`}>
              <Mail size={13} />
              <span>{email}</span>
            </a>
            <a href={tel} className="utility-phone">
              <Phone size={13} />
              <span>{phone}</span>
            </a>
          </div>
          <div className="relative" data-lang>
            <button
              type="button"
              className="utility-lang-btn"
              aria-expanded={langOpen}
              aria-label="Select language"
              onClick={() => setLangOpen((prev) => !prev)}
            >
              <Globe size={13} />
              <span>{currentLangLabel}</span>
              <ChevronDown size={13} />
            </button>
            {langOpen && (
              <div className="utility-lang-menu" role="menu">
                {availableLanguages.map((langOption) => (
                  <button
                    key={langOption.code}
                    type="button"
                    role="menuitem"
                    className={currentLang === langOption.code ? 'active' : ''}
                    onClick={() => {
                      switchLanguage(langOption.code);
                      setLangOpen(false);
                    }}
                  >
                    {langOption.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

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

      <div className="topline">
        <Link to={buildPath('/')} aria-label="Chembros Pharma Home">
          <BrandLogo className="brand" />
        </Link>
        <nav className="hidden lg:block" aria-label="Main navigation">
          <ul className="nav-list">{links.map((item) => navItem(item))}</ul>
        </nav>
        <div className="actions">
          <div ref={searchRef} className="relative flex items-center">
            <button
              type="button"
              className="search-icon-btn"
              aria-label="Open product search"
              aria-expanded={searchOpen}
              onClick={() => {
                setDivisionsOpen(false);
                setNewsOpen(false);
                setProductsOpen(false);
                setSearchOpen((prev) => !prev);
              }}
            >
              <Search size={18} />
            </button>
            {searchOpen && (
              <div className="search-popover">
                <form onSubmit={handleSearchSubmit} className="flex items-center">
                  <input
                    autoFocus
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
                        onClick={() => {
                          setShowSuggestions(false);
                          setSearchOpen(false);
                        }}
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
            )}
          </div>
          <Link to={buildPath('/request-quote')} className="quote hidden lg:inline-flex">
            <span>Request an Enquiry</span>
            <ArrowRight size={15} />
          </Link>
          <button
            type="button"
            aria-label="Toggle navigation menu"
            className="mobile-menu-btn lg:hidden"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>
      {mobileMenuOpen && (
        <nav className="phone-menu lg:hidden" aria-label="Mobile navigation">
          <ul>
            {[
              ...links,
              ['Quality', '/quality'],
              ['Academic Programme', '/academic-program']
            ].map((item) => navItem(item, true))}
          </ul>
          <Link
            to={buildPath('/request-quote')}
            className="quote mt-5 w-full"
            onClick={() => setMobileMenuOpen(false)}
          >
            <span>Request an Enquiry</span>
            <ArrowRight size={15} />
          </Link>
          <form onSubmit={handleSearchSubmit} className="mt-4 flex items-center">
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
        </nav>
      )}
    </header>
  );
};
export default PublicHeader;
