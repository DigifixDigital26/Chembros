import React, { useEffect, useState, useRef } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  Download,
  FileText,
  Mail,
  Paperclip,
  Send
} from 'lucide-react';

import api from '../../services/api.js';
import { useLocalizedPath } from '../../hooks/useLocalizedPath.js';
import { getLocalizedValue, resolveAssetUrl } from '../../utils/formatters.js';
import SeoHead from '../../components/common/SeoHead.jsx';
import StockBadge from '../../components/common/StockBadge.jsx';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import ProductCard from '../../components/public/ProductCard.jsx';
import { DEMO_PRODUCTS } from '../../data/demoProducts.js';

const ProductDetailsPage = () => {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const { t } = useTranslation();
  const { currentLang, buildPath } = useLocalizedPath();
  const inquirySectionRef = useRef(null);

  const [product, setProduct] = useState(null);
  const [selectedPack, setSelectedPack] = useState('');
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [copiedField, setCopiedField] = useState('');

  const handleCopy = async (field, text) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(String(text));
      setCopiedField(field);
      setTimeout(() => setCopiedField((prev) => (prev === field ? '' : prev)), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  // Direct Product Inquiry Form State
  const [formState, setFormState] = useState({
    fullName: '',
    companyName: '',
    email: '',
    phone: '',
    requiredQuantity: '',
    projectRequirements: '',
    message: ''
  });

  const [attachment, setAttachment] = useState(null);
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formFeedback, setFormFeedback] = useState(null);

  // Load Product
  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    setLoading(true);
    setError('');
    setActiveImgIdx(0);
    setFormFeedback(null);

    const loadProduct = async () => {
      try {
        const { data } = await api.get(
          `/products/slug/${encodeURIComponent(slug)}`, { signal: controller.signal }
        );

        if (!active) return;

        setProduct(data.product);
        const availablePacks = Array.isArray(data.product?.packSizes)
          ? data.product.packSizes.filter(Boolean)
          : [];
        const requestedPack = searchParams.get('packSize') || '';
        const initialPack = availablePacks.includes(requestedPack)
          ? requestedPack
          : availablePacks[0] || '';
        setSelectedPack(initialPack);
        if (initialPack) {
          setFormState((prev) => ({
            ...prev,
            requiredQuantity: prev.requiredQuantity || initialPack
          }));
        }
        setRelatedProducts(data.relatedProducts || []);

      } catch (err) {
        if (!active) return;

        const demoCandidate = DEMO_PRODUCTS.find(
          (d) => d.slug === slug
        );

        if (import.meta.env.DEV && err.response?.status === 404 && demoCandidate) {
          try {
            const probe = await api.get('/products', {
              params: { limit: 1 }
            });

            if (
              active &&
              (probe.data?.pagination?.total ?? 0) === 0
            ) {
              setProduct(demoCandidate);

              setRelatedProducts(
                DEMO_PRODUCTS
                  .filter((d) => d.slug !== slug)
                  .slice(0, 3)
              );

              return;
            }
          } catch {
            // Fall through to API error handling
          }
        }

        setError(
          err.response?.status !== 404
            ? t('products.loadError', {
                defaultValue: 'Unable to load product details right now.'
              })
            : t('products.noResultsTitle')
        );

      } finally {
        if (active) setLoading(false);
      }
    };

    loadProduct();

    return () => {
      active = false;
      controller.abort();
    };
  }, [slug, t]);

  // Product Inquiry Submit
  const handleInquirySubmit = async (e) => {
    e.preventDefault();
    setFormFeedback(null);

    if (product.status === 'archived' || product.status === 'discontinued') {
      return setFormFeedback({
        type: 'error',
        text: 'This product is discontinued and not available for quotation.'
      });
    }

    const availablePacks = Array.isArray(product.packSizes) ? product.packSizes.filter(Boolean) : [];
    if (availablePacks.length > 0 && selectedPack && !availablePacks.includes(selectedPack)) {
      return setFormFeedback({
        type: 'error',
        text: 'Please select a valid available pack size.'
      });
    }

    if (!formState.fullName.trim()) {
      return setFormFeedback({
        type: 'error',
        text: t('forms.validation.fullNameRequired')
      });
    }

    if (!/^\S+@\S+\.\S+$/.test(formState.email.trim())) {
      return setFormFeedback({
        type: 'error',
        text: t('forms.validation.emailInvalid')
      });
    }

    if (
      !formState.requiredQuantity.trim() &&
      !formState.projectRequirements.trim()
    ) {
      return setFormFeedback({
        type: 'error',
        text: t('forms.validation.requirementsRequired')
      });
    }

    // DPDP Privacy Consent Validation
    if (!privacyConsent) {
      return setFormFeedback({
        type: 'error',
        text: t('forms.validation.privacyRequired')
      });
    }

    setSubmitting(true);

    try {
      const payload = new FormData();

      payload.append('type', 'quote');
      payload.append('fullName', formState.fullName.trim());
      payload.append('companyName', formState.companyName.trim());
      payload.append('email', formState.email.trim());
      payload.append('phone', formState.phone.trim());

      if (!product.isDemo && product._id) {
        payload.append('product', product._id);
      }

      payload.append(
        'productName',
        `${getLocalizedValue(product.translations, currentLang, 'name')} (${product.sku})`
      );

      payload.append(
        'requiredQuantity',
        formState.requiredQuantity.trim()
      );

      payload.append(
        'projectRequirements',
        formState.projectRequirements.trim()
      );

      payload.append('message', formState.message.trim());
      payload.append('language', currentLang);
      payload.append('casNumber', product.casNumber || '');
      payload.append('privacyConsent', 'true');
      payload.append('consent', 'true');

      if (attachment) {
        payload.append('attachment', attachment);
      }

      const { data } = await api.post('/inquiries', payload);

      setFormFeedback({
        type: 'success',
        text: t('forms.successMessage', {
          ref: data.inquiry?.inquiryNumber || ''
        })
      });

      // Reset Form
      setFormState({
        fullName: '',
        companyName: '',
        email: '',
        phone: '',
        requiredQuantity: '',
        projectRequirements: '',
        message: ''
      });

      setAttachment(null);
      setPrivacyConsent(false);

    } catch (err) {
      setFormFeedback({
        type: 'error',
        text: err.response?.data?.message || t('forms.errorFallback')
      });

    } finally {
      setSubmitting(false);
    }
  };

  // Loading State
  if (loading) return <LoadingSpinner />;

  // Error State
  if (error || !product) {
    return (
      <div className="container-corporate py-20 text-center">
        <SeoHead
          title={error || t('products.noResultsTitle')}
          noindex
        />

        <h1 className="text-2xl font-bold text-[#183153]">
          {error || t('products.noResultsTitle')}
        </h1>

        <p className="mt-2 text-sm text-[#687583]">
          {t('products.noResultsDesc')}
        </p>

        <Link
          to={buildPath('/products')}
          className="btn-primary mt-6"
        >
          {t('home.viewAllProducts')}
        </Link>
      </div>
    );
  }

  // Product Data
  const name = getLocalizedValue(
    product.translations,
    currentLang,
    'name'
  );

  const shortDescription = getLocalizedValue(
    product.translations,
    currentLang,
    'shortDescription'
  );

  const description = getLocalizedValue(
    product.translations,
    currentLang,
    'description'
  );

  const specifications =
    product.translations?.[currentLang]?.specifications ||
    product.translations?.en?.specifications ||
    [];

  const categoryName = getLocalizedValue(
    product.category?.translations,
    currentLang,
    'name'
  );

  const images = product.images?.length ? product.images : [];

  const activeImage = resolveAssetUrl(
    images[activeImgIdx]?.url || ''
  );

  const tdsUrl = resolveAssetUrl(product.technicalDataSheet?.approved !== false ? product.technicalDataSheet?.url || '' : '');
  const sdsUrl = resolveAssetUrl(product.safetyDataSheet?.approved !== false ? product.safetyDataSheet?.url || '' : '');
  const coaUrl = resolveAssetUrl(product.coaDocument?.approved !== false ? product.coaDocument?.url || '' : '');
  const hplcUrl = resolveAssetUrl(product.hplcReport?.approved !== false ? product.hplcReport?.url || '' : '');
  const nmrUrl = resolveAssetUrl(product.nmrReport?.approved !== false ? product.nmrReport?.url || '' : '');

  const pdfDownloadUrl = !product.isDemo
    ? resolveAssetUrl(`/api/products/slug/${encodeURIComponent(product.slug)}/pdf?lang=${currentLang}`)
    : '';

  const availabilityText =
    product.availabilityStatus === 'in_stock' || (!product.availabilityStatus && product.stockStatus === 'in_stock')
      ? t('products.stock.in_stock')
      : t('products.stock.out_of_stock');

  const productStructuredData = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name,
    sku: product.sku,
    description: shortDescription || description || undefined,
    image: activeImage ? new URL(activeImage, import.meta.env.VITE_PUBLIC_SITE_URL).href : undefined,
    brand: { '@type': 'Brand', name: 'Chembros Pharma' },
    category: categoryName || undefined
  };

  return (
    <>
      <SeoHead
        title={`${name} (${product.sku})`}
        noindex={Boolean(product.isDemo)}
        canonicalPath={'/products/' + encodeURIComponent(product.slug)}
        description={shortDescription || description || [name, product.sku, categoryName, product.casNumber].filter(Boolean).join(' · ')}
        ogType="product"
        ogImage={activeImage}
        structuredData={productStructuredData}
      />

      {/* Breadcrumb */}
      <div className="border-b border-[#E3E8ED] bg-[#F5F7F9] py-3 text-xs text-[#687583]">
        <div className="container-corporate flex flex-wrap items-center gap-1.5">

          <Link to={buildPath('/')} className="hover:text-[#183153]">
            {t('products.details.breadcrumbHome')}
          </Link>

          <ChevronRight className="h-3.5 w-3.5" />

          <Link
            to={buildPath('/products')}
            className="hover:text-[#183153]"
          >
            {t('products.details.breadcrumbProducts')}
          </Link>

          {categoryName && (
            <>
              <ChevronRight className="h-3.5 w-3.5" />

              <Link
                to={`${buildPath('/products')}?category=${product.category.slug}`}
                className="hover:text-[#183153]"
              >
                {categoryName}
              </Link>
            </>
          )}

          <ChevronRight className="h-3.5 w-3.5" />

          <span className="font-medium text-[#183153]">
            {product.sku}
          </span>

        </div>
      </div>

      {/* Main Detail Section */}
      <section className="bg-white py-10">
        <div className="container-corporate grid gap-10 lg:grid-cols-12">

          {/* Left: Product Image Viewer */}
          <div className="min-w-0 lg:col-span-5">

            <div className="flex h-64 items-center justify-center rounded border border-[#E3E8ED] bg-[#F5F7F9] p-4 sm:h-80 sm:p-6 lg:h-96">

              {activeImage ? (
                <img
                  src={activeImage} width="640" height="480"
                  alt={name}
                  loading="eager"
                  decoding="async"
                  className="max-h-full max-w-full object-contain"
                />
              ) : (
                <span className="text-sm font-semibold text-[#687583]">
                  {product.sku}
                </span>
              )}

            </div>

            {images.length > 1 && (
              <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">

                {images.map((img, idx) => (
                  <button
                    key={img.url + idx}
                    type="button"
                    onClick={() => setActiveImgIdx(idx)}
                    className={`flex h-20 items-center justify-center rounded border bg-[#F5F7F9] p-2 ${
                      idx === activeImgIdx
                        ? 'border-[#183153] ring-1 ring-[#183153]'
                        : 'border-[#E3E8ED]'
                    }`}
                  >
                    <img
                      src={resolveAssetUrl(img.url)} width="96" height="72"
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="max-h-full max-w-full object-contain"
                    />
                  </button>
                ))}

              </div>
            )}

          </div>

          {/* Right: Summary & Chemical Identifiers */}
          <div className="min-w-0 lg:col-span-7">

            <div className="flex flex-wrap items-center gap-2.5">

              <StockBadge status={product.stockStatus} />

              {categoryName && (
                <span className="rounded border border-[#E3E8ED] bg-[#F5F7F9] px-2.5 py-0.5 text-xs font-medium text-[#315B85]">
                  {categoryName}
                </span>
              )}

              <span className="text-xs font-semibold text-[#687583]">
                {t('products.sku')}: {product.sku}
              </span>

            </div>

            <h1 className="mt-3 text-2xl font-bold leading-snug text-[#183153] sm:text-3xl">
              {name}
            </h1>

            {shortDescription && (
              <p className="mt-2.5 text-sm leading-relaxed text-[#687583]">
                {shortDescription}
              </p>
            )}

            {product.showPrice && product.price !== null && (
              <div className="mt-4 inline-flex items-baseline gap-2 rounded border border-[#E3E8ED] bg-[#F5F7F9] px-3.5 py-2">

                <span className="text-xs font-medium text-[#687583]">
                  {t('products.priceRef')}:
                </span>

                <span className="text-base font-bold text-[#183153]">
                  {product.currency || 'USD'}{' '}
                  {Number(product.price).toLocaleString()}
                </span>

              </div>
            )}

            {/* Chemical Information Table (only non-empty fields) */}
            {(() => {
              const infoRows = [
                product.sku ? { key: 'sku', label: t('products.sku'), value: product.sku } : null,
                categoryName ? { key: 'category', label: t('products.category'), value: categoryName } : null,
                product.casNumber ? { key: 'cas', label: t('products.cas'), value: product.casNumber } : null,
                product.molecularFormula
                  ? { key: 'formula', label: t('products.formula'), value: product.molecularFormula }
                  : null,
                product.molecularWeight
                  ? { key: 'mw', label: t('products.mw'), value: product.molecularWeight }
                  : null,
                product.purity
                  ? { key: 'purity', label: t('products.purity', { defaultValue: 'Purity' }), value: product.purity }
                  : null,
                product.storageCondition
                  ? { key: 'storage', label: t('products.storageCondition', { defaultValue: 'Storage Conditions' }), value: product.storageCondition }
                  : null,
                product.leadTime
                  ? { key: 'leadTime', label: t('products.leadTime', { defaultValue: 'Lead Time' }), value: product.leadTime }
                  : null,
                { key: 'availability', label: t('products.availability', { defaultValue: 'Availability' }), value: availabilityText },
                product.pubchemCid
                  ? { key: 'pubchemCid', label: t('products.pubchemCid'), value: String(product.pubchemCid), copyable: true }
                  : null,
                product.smiles
                  ? { key: 'smiles', label: t('products.smiles'), value: product.smiles, mono: true, copyable: true }
                  : null
              ].filter(Boolean);

              if (infoRows.length === 0) return null;

              return (
                <div className="mt-6 rounded border border-[#E3E8ED]">
                  <div className="border-b border-[#E3E8ED] bg-[#F5F7F9] px-4 py-2.5">
                    <h2 className="text-xs font-semibold uppercase tracking-wide text-[#183153]">
                      {t('products.details.chemicalInfo')}
                    </h2>
                  </div>

                  <dl className="divide-y divide-[#E3E8ED] text-sm">
                    {infoRows.map((row) => (
                      <div
                        key={row.key}
                        className="grid grid-cols-1 gap-1 px-4 py-2.5 sm:grid-cols-3 sm:gap-4"
                      >
                        <dt className="font-medium text-[#687583]">{row.label}</dt>
                        <dd className="flex min-w-0 items-start justify-between gap-2 font-medium text-[#303B46] sm:col-span-2">
                          <span
                            className={`min-w-0 ${
                              row.mono ? 'break-all font-mono text-xs leading-relaxed text-[#183153]' : 'break-words'
                            }`}
                          >
                            {row.value}
                          </span>
                          {row.copyable && (
                            <button
                              type="button"
                              onClick={() => handleCopy(row.key, row.value)}
                              title={t('products.details.copy')}
                              aria-label={`${t('products.details.copy')} ${row.label}`}
                              className="inline-flex shrink-0 items-center gap-1 rounded border border-[#E3E8ED] bg-[#F5F7F9] px-2 py-0.5 text-[11px] font-medium text-[#315B85] transition-colors hover:border-[#315B85] hover:bg-white"
                            >
                              {copiedField === row.key ? (
                                <>
                                  <Check className="h-3 w-3 text-[#4D8985]" />
                                  <span>{t('products.details.copied')}</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" />
                                  <span>{t('products.details.copy')}</span>
                                </>
                              )}
                            </button>
                          )}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              );
            })()}

            {/* What We Offer */}
            {product.whatWeOffer && (
              <div className="mt-6 rounded border border-[#E3E8ED] bg-white">
                <div className="border-b border-[#E3E8ED] bg-[#F5F7F9] px-4 py-2.5">
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-[#183153]">
                    {t('products.whatWeOffer')}
                  </h2>
                </div>
                <div className="p-4">
                  <p className="whitespace-pre-line text-sm leading-relaxed text-[#303B46]">
                    {product.whatWeOffer}
                  </p>
                </div>
              </div>
            )}

            {/* Interactive Pack Size Selector */}
            {product.packSizes?.length > 0 && (
              <div className="mt-5">
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#1B2A41]">
                  Select Pack Size
                </span>
                <div className="flex flex-wrap gap-2">
                  {product.packSizes.filter(Boolean).map((pack) => {
                    const isSelected = selectedPack === pack;
                    return (
                      <button
                        key={pack}
                        type="button"
                        onClick={() => {
                          setSelectedPack(pack);
                          setFormState((prev) => ({ ...prev, requiredQuantity: pack }));
                        }}
                        aria-pressed={isSelected}
                        className={`rounded border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          isSelected
                            ? 'border-[#1B2A41] bg-[#1B2A41] text-white'
                            : 'border-[#D4DBE4] bg-[#F1F4F8] text-[#1B2A41] hover:border-[#1B2A41]'
                        }`}
                      >
                        {pack}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Document Downloads */}
            <div className="mt-6 rounded border border-[#E3E8ED] bg-[#F5F7F9] p-4">

              <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#183153]">
                <FileText className="h-4 w-4 text-[#4D8985]" />
                <span>{t('products.details.documents')}</span>
              </h2>

              {coaUrl || hplcUrl || nmrUrl || tdsUrl || sdsUrl ? (
                <div className="mt-3 flex flex-wrap gap-3">
                  {[
                    { url: coaUrl, filename: product.coaDocument?.filename || `${product.sku}-CoA.pdf`, label: t('products.details.downloadCoa', { defaultValue: 'Download CoA' }) },
                    { url: hplcUrl, filename: product.hplcReport?.filename || `${product.sku}-HPLC.pdf`, label: t('products.details.downloadHplc', { defaultValue: 'Download HPLC Report' }) },
                    { url: nmrUrl, filename: product.nmrReport?.filename || `${product.sku}-NMR.pdf`, label: t('products.details.downloadNmr', { defaultValue: 'Download NMR Report' }) },
                    { url: tdsUrl, filename: product.technicalDataSheet?.filename || `${product.sku}-TDS.pdf`, label: t('products.details.downloadTds') },
                    { url: sdsUrl, filename: product.safetyDataSheet?.filename || `${product.sku}-SDS.pdf`, label: t('products.details.downloadSds') }
                  ]
                    .filter((d) => Boolean(d.url))
                    .map((docItem) => (
                      <a
                        key={docItem.label}
                        href={docItem.url}
                        download={docItem.filename}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-outline w-full justify-center bg-white text-xs sm:w-auto"
                      >
                        <Download className="h-3.5 w-3.5 shrink-0 text-[#315B85]" />
                        <span>{docItem.label}</span>
                      </a>
                    ))}
                </div>
              ) : (
                <p className="mt-2 text-xs text-[#687583]">
                  {t('products.details.noDocuments')}
                </p>
              )}

            </div>

            {/* Action Buttons */}
            <div className="mt-6 flex flex-wrap gap-3">
              {pdfDownloadUrl && (
                <a
                  href={pdfDownloadUrl}
                  download={`${product.slug || product.sku}-datasheet.pdf`}
                  className="btn-outline w-full justify-center border-[#183153] text-[#183153] px-5 py-2.5 sm:w-auto"
                >
                  <Download className="h-4 w-4" />
                  <span>{t('products.details.downloadProductPdf', { defaultValue: 'Download Product PDF' })}</span>
                </a>
              )}

              {product.status === 'archived' || product.status === 'discontinued' ? (
                <span className="inline-flex cursor-not-allowed items-center rounded border border-[#D4DBE4] bg-[#F1F4F8] px-6 py-2.5 text-sm font-medium text-[#4A5565]">
                  Discontinued
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (selectedPack) {
                      setFormState((prev) => ({ ...prev, requiredQuantity: selectedPack }));
                    }
                    inquirySectionRef.current?.scrollIntoView({
                      behavior: 'smooth'
                    });
                  }}
                  className="btn-public-navy w-full px-6 py-2.5 sm:w-auto"
                >
                  <Send className="h-4 w-4" />
                  <span>Request a Quote</span>
                </button>
              )}

              <Link
                to={`${buildPath('/contact')}?subject=${encodeURIComponent(`Sales Inquiry: ${product.sku}`)}`}
                className="btn-outline w-full px-6 py-2.5 sm:w-auto"
              >
                <Mail className="h-4 w-4" />
                <span>{t('products.details.contactSales')}</span>
              </Link>

            </div>

            <p className="mt-4 text-xs text-[#687583]">
              {t('products.details.researchUseNotice')}
            </p>

          </div>
        </div>
      </section>

      {/* Product Overview & Technical Specifications */}
      {(description || specifications.length > 0) && (
        <section className="border-y border-[#E3E8ED] bg-[#F5F7F9] py-10">
          <div className="container-corporate grid gap-8 lg:grid-cols-12">

            {description && (
              <div className={`card-corporate p-6 ${specifications.length > 0 ? 'lg:col-span-6' : 'lg:col-span-12'}`}>

                <h2 className="section-heading-bar text-lg font-bold text-[#183153]">
                  {t('products.details.overview')}
                </h2>

                <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-[#303B46]">
                  {description}
                </p>

              </div>
            )}

            {specifications.length > 0 && (
              <div className={`card-corporate p-6 ${description ? 'lg:col-span-6' : 'lg:col-span-12'}`}>

                <h2 className="section-heading-bar text-lg font-bold text-[#183153]">
                  {t('products.details.technicalSpecs')}
                </h2>

                <dl className="mt-4 divide-y divide-[#E3E8ED] text-sm">

                  {specifications.map((spec, idx) => (
                    <div
                      key={spec.label + idx}
                      className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                    >
                      <dt className="text-[#687583]">
                        {spec.label}
                      </dt>

                      <dd className="min-w-0 break-words font-medium text-[#183153] sm:text-right">
                        {spec.value}
                      </dd>
                    </div>
                  ))}

                </dl>

              </div>
            )}
          </div>
        </section>
      )}

      {/* Inline Product Inquiry & Quote Request Form */}
      <section
        ref={inquirySectionRef}
        className="bg-white py-12"
      >
        <div className="container-corporate max-w-4xl">

          <div className="overflow-hidden rounded border border-[#E3E8ED] bg-white shadow-subtle">

            <div className="bg-[#1B2A41] px-6 py-4 text-white">

              <h2 className="font-display text-lg font-bold text-white">
                {t('products.details.directInquiryTitle')}
              </h2>

              <p className="mt-1 text-xs text-[#D5DAE3]">
                {t('products.details.directInquiryDesc')}
              </p>

            </div>

            <form
              onSubmit={handleInquirySubmit}
              className="space-y-4 p-6"
            >

              {/* Form Feedback */}
              {formFeedback && (
                <div
                  className={`flex items-start gap-2 rounded border px-4 py-3 text-sm ${
                    formFeedback.type === 'success'
                      ? 'border-[#4D8985]/40 bg-[#4D8985]/10 text-[#183153]'
                      : 'border-red-300 bg-red-50 text-red-800'
                  }`}
                >
                  {formFeedback.type === 'success' && (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4D8985]" />
                  )}

                  <span>{formFeedback.text}</span>
                </div>
              )}

              {/* Personal Information */}
              <div className="grid gap-4 sm:grid-cols-2">

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#183153]">
                    {t('forms.fullName')} *
                  </label>

                  <input
                    type="text"
                    required
                    value={formState.fullName}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        fullName: e.target.value
                      })
                    }
                    className="input-corporate"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#183153]">
                    {t('forms.companyName')}
                  </label>

                  <input
                    type="text"
                    value={formState.companyName}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        companyName: e.target.value
                      })
                    }
                    className="input-corporate"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#183153]">
                    {t('forms.businessEmail')} *
                  </label>

                  <input
                    type="email"
                    required
                    value={formState.email}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        email: e.target.value
                      })
                    }
                    className="input-corporate"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#183153]">
                    {t('forms.phone')}
                  </label>

                  <input
                    type="text"
                    value={formState.phone}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        phone: e.target.value
                      })
                    }
                    className="input-corporate"
                  />
                </div>

              </div>

              {/* Product and Quantity */}
              <div className="grid gap-4 sm:grid-cols-2">

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#183153]">
                    {t('forms.productName')}
                  </label>

                  <input
                    type="text"
                    readOnly
                    value={`${name} (${product.sku})`}
                    className="input-corporate bg-[#F5F7F9]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#183153]">
                    {t('forms.requiredQuantity')} *
                  </label>

                  <input
                    type="text"
                    required
                    placeholder={t('forms.quantityPlaceholder')}
                    value={formState.requiredQuantity}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        requiredQuantity: e.target.value
                      })
                    }
                    className="input-corporate"
                  />
                </div>

              </div>

              {/* Project Requirements */}
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#183153]">
                  {t('forms.projectRequirements')}
                </label>

                <textarea
                  rows="3"
                  value={formState.projectRequirements}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      projectRequirements: e.target.value
                    })
                  }
                  className="input-corporate"
                />
              </div>

              {/* Attachment */}
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#183153]">
                  {t('forms.attachment')}
                </label>

                <div className="flex flex-wrap items-center gap-3">

                  <label className="btn-outline cursor-pointer text-xs">
                    <Paperclip className="h-3.5 w-3.5" />

                    <span>{t('forms.chooseFile')}</span>

                    <input
                      type="file"
                      className="hidden"
                      accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp,.cdx,.cdxml,.mol,.sdf"
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        if (!file) {
                          setAttachment(null);
                          return;
                        }
                        const allowed = ['.pdf', '.doc', '.docx', '.png', '.jpg', '.jpeg', '.webp', '.cdx', '.cdxml', '.mol', '.sdf'];
                        const lower = file.name.toLowerCase();
                        if (!allowed.some((ext) => lower.endsWith(ext))) {
                          setFormFeedback({ type: 'error', text: t('forms.validation.fileTypeInvalid') });
                          e.target.value = '';
                          return;
                        }
                        if (file.size > 10 * 1024 * 1024) {
                          setFormFeedback({ type: 'error', text: t('forms.validation.fileSizeExceeded') });
                          e.target.value = '';
                          return;
                        }
                        setAttachment(file);
                      }}
                    />
                  </label>

                  {attachment && (
                    <span className="min-w-0 break-all text-xs text-[#303B46]">

                      {attachment.name}{' '}

                      <button
                        type="button"
                        onClick={() => setAttachment(null)}
                        className="ml-2 text-red-600 underline"
                      >
                        {t('forms.removeFile')}
                      </button>

                    </span>
                  )}

                </div>
              </div>

              {/* DPDP Privacy Consent */}
              <div className="flex items-start gap-3 pt-2">

                <input
                  id="productPrivacyConsent"
                  name="privacyConsent"
                  type="checkbox"
                  required
                  checked={privacyConsent}
                  onChange={(e) =>
                    setPrivacyConsent(e.target.checked)
                  }
                  className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-[#183153]"
                />

                <label
                  htmlFor="productPrivacyConsent"
                  className="cursor-pointer text-sm leading-relaxed text-[#303B46]"
                >
                  {t('forms.privacyConsentPrefix')}{' '}
                  <Link
                    to={buildPath('/privacy-policy')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#315B85] underline hover:text-[#183153]"
                  >
                    {t('footer.privacyPolicy')}
                  </Link>
                  {t('forms.privacyConsentSuffix')}
                  <span className="text-red-600"> *</span>
                </label>

              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={submitting || product.status === 'archived' || product.status === 'discontinued'}
                className="btn-public-navy w-full px-6 py-2.5 sm:w-auto"
              >
                {submitting
                  ? t('forms.submitting')
                  : t('forms.submitQuote')}
              </button>

            </form>
          </div>
        </div>
      </section>

      {/* Related Compounds */}
      {relatedProducts.length > 0 && (
        <section className="border-t border-[#E3E8ED] bg-[#F5F7F9] py-12">

          <div className="container-corporate">

            <h2 className="section-heading-bar mb-6 text-xl font-bold text-[#183153]">
              {t('products.details.relatedTitle')}
            </h2>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">

              {relatedProducts.map((rel) => (
                <ProductCard
                  key={rel._id}
                  product={rel}
                />
              ))}

            </div>
          </div>
        </section>
      )}

    </>
  );
};

export default ProductDetailsPage;