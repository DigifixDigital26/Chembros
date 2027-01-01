import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronDown, ChevronRight, ChevronUp, Search, SlidersHorizontal, X } from 'lucide-react';

import api from '../../services/api.js';
import { useSite } from '../../context/SiteContext.jsx';
import { useLocalizedPath } from '../../hooks/useLocalizedPath.js';
import { getLocalizedValue } from '../../utils/formatters.js';

import SeoHead from '../../components/common/SeoHead.jsx';
import ProductRow from '../../components/public/ProductRow.jsx';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import Pagination from '../../components/common/Pagination.jsx';
import CtaBanner from '../../components/public/CtaBanner.jsx';

const PAGE_SIZE = 15;

const FilterAccordion = ({ title, defaultOpen = false, children }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-[#D4DBE4] py-3 last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between text-left text-xs font-semibold text-[#1B2A41]"
        aria-expanded={open}
      >
        <span>{title}</span>
        {open ? <ChevronUp className="h-4 w-4 text-[#4A5565]" /> : <ChevronDown className="h-4 w-4 text-[#4A5565]" />}
      </button>
      {open && <div className="mt-2.5 space-y-1.5">{children}</div>}
    </div>
  );
};

const ProductsPage = () => {
  const { categories = [], loading: categoriesLoading } = useSite();
  const { currentLang, buildPath } = useLocalizedPath();
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // URL parameters
  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';
  const stockStatus = searchParams.get('stockStatus') || '';
  const sort = searchParams.get('sort') || 'relevance';
  const page = Math.max(1, parseInt(searchParams.get('page'), 10) || 1);

  // Client-side metadata filters derived from actual DB products
  const [impurityTypeFilter, setImpurityTypeFilter] = useState('');
  const [parentDrugFilter, setParentDrugFilter] = useState('');
  const [packSizeFilter, setPackSizeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [searchInput, setSearchInput] = useState(search);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === search) return undefined;
    const timer = setTimeout(() => {
      const next = new URLSearchParams(searchParams);
      if (trimmed) next.set('search', trimmed);
      else next.delete('search');
      next.delete('page');
      setSearchParams(next, { replace: true });
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput, search, searchParams, setSearchParams]);

  const backendSort = sort === 'name_asc' ? 'name_asc' : sort === 'newest' ? 'newest' : 'newest';

  const fetchProducts = useCallback(async (signal) => {
    setLoading(true);
    setApiError('');
    try {
      const { data } = await api.get('/products', {
        signal,
        params: {
          search: search || undefined,
          category: category || undefined,
          stockStatus: stockStatus || undefined,
          sort: backendSort,
          page,
          limit: PAGE_SIZE,
          lang: currentLang
        }
      });
      if (signal?.aborted) return;
      const dbProducts = data.products || [];
      const dbTotal = data.pagination?.total ?? 0;
      setProducts(dbProducts);
      setPagination(
        data.pagination || {
          total: dbTotal,
          page,
          pages: Math.max(1, Math.ceil(dbTotal / PAGE_SIZE))
        }
      );
    } catch (err) {
      if (signal?.aborted) return;
      setProducts([]);
      setPagination({ total: 0, page: 1, pages: 1 });
      setApiError(err.response?.data?.message || 'Unable to load products right now. Please try again shortly.');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [search, category, stockStatus, backendSort, page, currentLang]);

  useEffect(() => {
    const controller = new AbortController();
    fetchProducts(controller.signal);
    return () => controller.abort();
  }, [fetchProducts]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const clearFilters = () => {
    setSearchInput('');
    setImpurityTypeFilter('');
    setParentDrugFilter('');
    setPackSizeFilter('');
    setStatusFilter('');
    setSearchParams({});
  };

  // Derive available pack sizes and impurity/parent drug options from actual loaded products
  const availablePackSizes = useMemo(() => {
    const set = new Set();
    products.forEach((p) => {
      if (Array.isArray(p.packSizes)) {
        p.packSizes.forEach((s) => s && set.add(s));
      }
    });
    return Array.from(set);
  }, [products]);

  const impurityTypeOptions = ['Process Impurity', 'Degradation Impurity', 'Related Substance', 'Nitrosamine', 'Metabolite'];

  // Apply secondary client-side filters over the fetched page
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const name = getLocalizedValue(p.translations, currentLang, 'name') || '';
      const desc = getLocalizedValue(p.translations, currentLang, 'description') || '';
      const shortDesc = getLocalizedValue(p.translations, currentLang, 'shortDescription') || '';
      const combined = `${name} ${desc} ${shortDesc}`.toLowerCase();

      if (packSizeFilter && (!Array.isArray(p.packSizes) || !p.packSizes.includes(packSizeFilter))) {
        return false;
      }
      if (impurityTypeFilter && !combined.includes(impurityTypeFilter.toLowerCase().replace(' impurity', ''))) {
        return false;
      }
      if (parentDrugFilter.trim() && !combined.includes(parentDrugFilter.trim().toLowerCase())) {
        return false;
      }
      if (statusFilter === 'in_stock' && p.stockStatus !== 'in_stock') {
        return false;
      }
      if (statusFilter === 'on_request' && p.stockStatus === 'in_stock') {
        return false;
      }
      return true;
    });
  }, [products, packSizeFilter, impurityTypeFilter, parentDrugFilter, statusFilter, currentLang]);

  const activeCategoryObj = categories.find((c) => c.slug === category || c._id === category);
  const activeCategoryName = activeCategoryObj
    ? getLocalizedValue(activeCategoryObj.translations, currentLang, 'name')
    : '';

  const hasFilters = Boolean(
    search || category || stockStatus || impurityTypeFilter || parentDrugFilter || packSizeFilter || statusFilter
  );

  const renderFiltersSidebar = () => (
    <div className="rounded border border-[#D4DBE4] bg-white p-4">
      <div className="flex items-center justify-between border-b border-[#D4DBE4] pb-3">
        <h2 className="font-display text-sm font-bold text-[#1B2A41]">Filter by</h2>
        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="text-xs font-medium text-[#1B2A41] hover:underline"
          >
            Clear all
          </button>
        )}
      </div>

      {/* 1. Product Category */}
      <FilterAccordion title="Product Category" defaultOpen>
        <button
          type="button"
          onClick={() => updateParam('category', '')}
          className={`block w-full rounded px-2 py-1 text-left text-xs ${
            !category ? 'bg-[#F1F4F8] font-semibold text-[#1B2A41]' : 'text-[#4A5565] hover:bg-[#F1F4F8]'
          }`}
        >
          All Categories
        </button>
        {categories.map((cat) => {
          const isSelected = category === cat.slug || category === cat._id;
          return (
            <button
              key={cat._id || cat.slug}
              type="button"
              onClick={() => updateParam('category', isSelected ? '' : cat.slug)}
              className={`flex w-full items-center justify-between rounded px-2 py-1 text-left text-xs ${
                isSelected ? 'bg-[#F1F4F8] font-semibold text-[#1B2A41]' : 'text-[#4A5565] hover:bg-[#F1F4F8]'
              }`}
            >
              <span className="truncate">{getLocalizedValue(cat.translations, currentLang, 'name')}</span>
              {typeof cat.productCount === 'number' && (
                <span className="ml-2 text-[11px] text-[#4A5565]">{cat.productCount}</span>
              )}
            </button>
          );
        })}
      </FilterAccordion>

      {/* 2. Impurity Type */}
      <FilterAccordion title="Impurity Type">
        <button
          type="button"
          onClick={() => setImpurityTypeFilter('')}
          className={`block w-full rounded px-2 py-1 text-left text-xs ${
            !impurityTypeFilter ? 'bg-[#F1F4F8] font-semibold text-[#1B2A41]' : 'text-[#4A5565] hover:bg-[#F1F4F8]'
          }`}
        >
          All Types
        </button>
        {impurityTypeOptions.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => setImpurityTypeFilter((prev) => (prev === opt ? '' : opt))}
            className={`block w-full rounded px-2 py-1 text-left text-xs ${
              impurityTypeFilter === opt
                ? 'bg-[#F1F4F8] font-semibold text-[#1B2A41]'
                : 'text-[#4A5565] hover:bg-[#F1F4F8]'
            }`}
          >
            {opt}
          </button>
        ))}
      </FilterAccordion>

      {/* 3. Parent Drug */}
      <FilterAccordion title="Parent Drug">
        <input
          type="text"
          value={parentDrugFilter}
          onChange={(e) => setParentDrugFilter(e.target.value)}
          placeholder="Filter by parent drug..."
          className="w-full rounded border border-[#D4DBE4] bg-[#F1F4F8] px-2.5 py-1.5 text-xs text-[#1B2A41] placeholder-[#4A5565] focus:border-[#1B2A41] focus:bg-white focus:outline-none"
        />
      </FilterAccordion>

      {/* 4. Availability */}
      <FilterAccordion title="Availability" defaultOpen>
        {[
          { value: '', label: 'All Availability' },
          { value: 'in_stock', label: 'In Stock' },
          { value: 'low_stock', label: 'Low Stock' },
          { value: 'out_of_stock', label: 'On Request' }
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => updateParam('stockStatus', item.value)}
            className={`block w-full rounded px-2 py-1 text-left text-xs ${
              stockStatus === item.value
                ? 'bg-[#F1F4F8] font-semibold text-[#1B2A41]'
                : 'text-[#4A5565] hover:bg-[#F1F4F8]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </FilterAccordion>

      {/* 5. Pack Size */}
      <FilterAccordion title="Pack Size">
        {availablePackSizes.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {availablePackSizes.map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setPackSizeFilter((prev) => (prev === size ? '' : size))}
                className={`rounded border px-2 py-1 text-xs font-medium ${
                  packSizeFilter === size
                    ? 'border-[#1B2A41] bg-[#1B2A41] text-white'
                    : 'border-[#D4DBE4] bg-[#F1F4F8] text-[#1B2A41] hover:border-[#1B2A41]'
                }`}
              >
                {size}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[#4A5565]">Select a product to view available pack sizes.</p>
        )}
      </FilterAccordion>

      {/* 6. Product Status + In Stock Only Toggle */}
      <FilterAccordion title="Product Status" defaultOpen>
        {[
          { value: '', label: 'All Active Products' },
          { value: 'in_stock', label: 'In Stock' },
          { value: 'on_request', label: 'On Request' }
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => setStatusFilter(item.value)}
            className={`block w-full rounded px-2 py-1 text-left text-xs ${
              statusFilter === item.value
                ? 'bg-[#F1F4F8] font-semibold text-[#1B2A41]'
                : 'text-[#4A5565] hover:bg-[#F1F4F8]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </FilterAccordion>

      <div className="mt-3 flex items-center justify-between border-t border-[#D4DBE4] pt-3">
        <span className="text-xs font-semibold text-[#1B2A41]">In stock only</span>
        <button
          type="button"
          role="switch"
          aria-checked={stockStatus === 'in_stock'}
          onClick={() => updateParam('stockStatus', stockStatus === 'in_stock' ? '' : 'in_stock')}
          className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
            stockStatus === 'in_stock' ? 'bg-[#1B2A41]' : 'bg-[#D4DBE4]'
          }`}
        >
          <span
            className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
              stockStatus === 'in_stock' ? 'translate-x-4' : 'translate-x-1'
            }`}
          />
        </button>
      </div>
    </div>
  );

  return (
    <>
      <SeoHead
        title={(activeCategoryName ? activeCategoryName + ' | Products' : 'Products Catalog') + (page > 1 ? ' | Page ' + page : '')}
        description={activeCategoryName
          ? 'Browse ' + activeCategoryName + ' from Chembros Pharma. View compound specifications, pack sizes and availability.'
          : 'Browse research chemicals, API intermediates, pharmaceutical impurities, fluorescent dyes and specialty chemicals.'}
        noindex={Boolean(search || stockStatus || apiError || (category && !categoriesLoading && !activeCategoryObj) || (!loading && page > 1 && page > pagination.pages))}
        canonicalPath={'/products' + (activeCategoryObj || page > 1 ? '?' + [
          activeCategoryObj && 'category=' + encodeURIComponent(activeCategoryObj.slug), page > 1 && 'page=' + page
        ].filter(Boolean).join('&') : '')}
      />

      {/* Breadcrumb Bar */}
      <div className="border-b border-[#D4DBE4] bg-[#F1F4F8] py-3 text-xs text-[#4A5565]">
        <div className="container-corporate flex flex-wrap items-center gap-1.5">
          <Link to={buildPath('/')} className="hover:text-[#1B2A41]">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link to={buildPath('/products')} className="hover:text-[#1B2A41]">
            Products
          </Link>
          {activeCategoryName && (
            <>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="font-semibold text-[#1B2A41]">{activeCategoryName}</span>
            </>
          )}
        </div>
      </div>

      {/* Two-Column Product Catalog */}
      <section className="bg-white py-8 sm:py-10">
        <div className="container-corporate">
          {/* Top Title, Search & Sorting */}
          <div className="mb-6 flex flex-col gap-4 border-b border-[#D4DBE4] pb-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="font-display text-2xl font-bold text-[#1B2A41] sm:text-3xl">
                {activeCategoryName || 'Products'}
                <span className="ml-2 text-base font-normal text-[#4A5565]">
                  ({pagination.total || filteredProducts.length})
                </span>
              </h1>
              <div className="mt-2 h-[2px] w-12 bg-[#C62828]" aria-hidden="true" />
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  updateParam('search', searchInput.trim());
                }}
                className="flex flex-1 sm:w-72"
              >
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search name, CAS or catalog no."
                  aria-label="Search name, CAS or catalog no."
                  className="h-10 min-w-0 flex-1 rounded-l border border-r-0 border-[#D4DBE4] bg-[#F1F4F8] px-3 text-xs text-[#1B2A41] placeholder-[#4A5565] focus:border-[#1B2A41] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Search products"
                  className="inline-flex h-10 shrink-0 items-center justify-center rounded-r border border-[#1B2A41] bg-[#1B2A41] px-3.5 text-white hover:bg-[#131F30]"
                >
                  <Search className="h-4 w-4" />
                </button>
              </form>

              <div className="flex items-center gap-2">
                <label htmlFor="sort-select" className="text-xs font-medium text-[#4A5565]">
                  Sort:
                </label>
                <select
                  id="sort-select"
                  value={sort}
                  onChange={(e) => updateParam('sort', e.target.value)}
                  className="h-10 rounded border border-[#D4DBE4] bg-white px-3 text-xs font-medium text-[#1B2A41] focus:border-[#1B2A41] focus:outline-none"
                >
                  <option value="relevance">Relevance</option>
                  <option value="name_asc">Product Name</option>
                  <option value="newest">Recently Added</option>
                </select>

                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen((prev) => !prev)}
                  className="inline-flex h-10 items-center gap-1.5 rounded border border-[#D4DBE4] bg-[#F1F4F8] px-3 text-xs font-semibold text-[#1B2A41] lg:hidden"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>Filters</span>
                </button>
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left Sidebar: Filters */}
            <aside className={`${mobileFiltersOpen ? 'block' : 'hidden'} lg:col-span-3 lg:block`}>
              <div className="mb-3 flex items-center justify-between lg:hidden">
                <span className="text-xs font-semibold text-[#1B2A41]">Product Filters</span>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  className="inline-flex items-center gap-1 text-xs text-[#4A5565]"
                >
                  <X className="h-4 w-4" />
                  <span>Close</span>
                </button>
              </div>
              {renderFiltersSidebar()}
            </aside>

            {/* Main Content Area: One Product Per Row */}
            <div className="min-w-0 lg:col-span-9">
              {loading ? (
                <LoadingSpinner />
              ) : apiError ? (
                <div className="rounded border border-[#D4DBE4] bg-[#F1F4F8] p-8 text-center">
                  <p className="text-sm font-medium text-[#1B2A41]">{apiError}</p>
                  <button type="button" onClick={() => fetchProducts()} className="btn-public-navy mt-4 text-xs">
                    Retry
                  </button>
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="rounded border border-[#D4DBE4] bg-[#F1F4F8] p-10 text-center">
                  <h2 className="font-display text-lg font-bold text-[#1B2A41]">No matching products found</h2>
                  <p className="mt-1.5 text-sm text-[#4A5565]">
                    Try adjusting your search terms or filters, or request a custom synthesis quote.
                  </p>
                  <div className="mt-5 flex flex-wrap justify-center gap-3">
                    {hasFilters && (
                      <button type="button" onClick={clearFilters} className="btn-public-outline text-xs">
                        Reset Filters
                      </button>
                    )}
                    <Link to={buildPath('/request-quote')} className="btn-public-navy text-xs">
                      Request a Quote
                    </Link>
                  </div>
                </div>
              ) : (
                <>
                  <div className="divide-y divide-[#D4DBE4] overflow-hidden rounded border border-[#D4DBE4] bg-white">
                    {filteredProducts.map((product) => (
                      <ProductRow key={product._id || product.id} product={product} />
                    ))}
                  </div>

                  {pagination.pages > 1 && (
                    <div className="mt-6">
                      <Pagination
                        page={pagination.page}
                        pages={pagination.pages}
                        onPageChange={(nextPage) => updateParam('page', String(nextPage))}
                      />
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      <CtaBanner />
    </>
  );
};

export default ProductsPage;
