import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, Lock, Paperclip, Send } from 'lucide-react';
import api from '../../services/api.js';
import { useLocalizedPath } from '../../hooks/useLocalizedPath.js';
import { getLocalizedValue } from '../../utils/formatters.js';
import { DIVISIONS } from '../../data/divisionsData.js';
import SeoHead from '../../components/common/SeoHead.jsx';
import { DEMO_PRODUCTS } from '../../data/demoProducts.js';

const SERVICE_CATEGORIES = [
  ...DIVISIONS.map((d) => d.serviceCategoryValue),
  'Product Catalogue / Reference Standards'
];

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [
  '.pdf',
  '.doc',
  '.docx',
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.cdx',
  '.cdxml',
  '.mol',
  '.sdf'
];
const UUID_OR_INT_REGEX = /^(?:[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}|[1-9]\d{0,18})$/i;

const RequestQuotePage = () => {
  const { t } = useTranslation();
  const { currentLang, buildPath } = useLocalizedPath();
  const [searchParams] = useSearchParams();

  const [catalogProducts, setCatalogProducts] = useState([]);
  const [selectedPackSize, setSelectedPackSize] = useState(searchParams.get('packSize') || '');
  const [formState, setFormState] = useState({
    serviceCategory: searchParams.get('service') || '',
    fullName: '',
    companyName: '',
    email: '',
    country: '',
    phone: '',
    productId: '',
    productName: '',
    casNumber: '',
    requiredQuantity: '',
    targetPurity: '',
    projectRequirements: '',
    ndaRequested: false,
    privacyConsent: false,
    website: '' // honeypot
  });
  const [attachment, setAttachment] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    const productParam = searchParams.get('product');
    const packParam = searchParams.get('packSize') || '';
    const serviceParam = searchParams.get('service');
    if (serviceParam) {
      setFormState((prev) => ({ ...prev, serviceCategory: serviceParam }));
    }

    api
      .get('/products', { params: { limit: 50, sort: 'name_asc' } })
      .then(({ data }) => {
        const dbList = data.products || [];
        setCatalogProducts(dbList);
        if (productParam) {
          const match = dbList.find((p) => p.slug === productParam || p._id === productParam || p.sku === productParam);
          if (match) {
            const packs = Array.isArray(match.packSizes) ? match.packSizes.filter(Boolean) : [];
            const validPack = packs.includes(packParam) ? packParam : packs[0] || '';
            setSelectedPackSize(validPack);
            setFormState((prev) => ({
              ...prev,
              serviceCategory: prev.serviceCategory || 'Product Catalogue / Reference Standards',
              productId: match._id,
              productName: `${getLocalizedValue(match.translations, currentLang, 'name')} (${match.sku})`,
              casNumber: match.casNumber || prev.casNumber,
              requiredQuantity: validPack || prev.requiredQuantity
            }));
          }
        }
      })
      .catch(() => {});
  }, [currentLang, searchParams]);

  const handleProductSelect = (e) => {
    const selectedId = e.target.value;
    const match = catalogProducts.find((p) => p._id === selectedId);
    const packs = Array.isArray(match?.packSizes) ? match.packSizes.filter(Boolean) : [];
    const firstPack = packs[0] || '';
    setSelectedPackSize(firstPack);
    setFormState((prev) => ({
      ...prev,
      productId: selectedId,
      productName: match ? `${getLocalizedValue(match.translations, currentLang, 'name')} (${match.sku})` : '',
      casNumber: match?.casNumber || '',
      requiredQuantity: firstPack || prev.requiredQuantity
    }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setAttachment(null);
      return;
    }
    const lowerName = file.name.toLowerCase();
    const validExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    if (!validExt) {
      setFeedback({
        type: 'error',
        text: t('forms.validation.fileTypeInvalid')
      });
      e.target.value = '';
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setFeedback({
        type: 'error',
        text: t('forms.validation.fileSizeExceeded')
      });
      e.target.value = '';
      return;
    }
    setFeedback(null);
    setAttachment(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);

    if (!formState.serviceCategory) {
      return setFeedback({ type: 'error', text: t('forms.validation.serviceRequired') });
    }
    if (!formState.fullName.trim()) {
      return setFeedback({ type: 'error', text: t('forms.validation.fullNameRequired') });
    }
    if (!formState.companyName.trim()) {
      return setFeedback({ type: 'error', text: t('forms.validation.companyRequired') });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(formState.email.trim())) {
      return setFeedback({ type: 'error', text: t('forms.validation.emailInvalid') });
    }
    if (!formState.country.trim()) {
      return setFeedback({ type: 'error', text: t('forms.validation.countryRequired') });
    }
    if (!formState.productName.trim() && !formState.productId) {
      return setFeedback({ type: 'error', text: t('forms.validation.productRequired') });
    }
    if (!formState.requiredQuantity.trim()) {
      return setFeedback({ type: 'error', text: t('forms.validation.quantityRequired') });
    }
    if (!formState.projectRequirements.trim()) {
      return setFeedback({ type: 'error', text: t('forms.validation.requirementsRequired') });
    }
    if (!formState.privacyConsent) {
      return setFeedback({
        type: 'error',
        text: t('forms.validation.privacyRequired')
      });
    }

    setSubmitting(true);
    try {
      const payload = new FormData();
      payload.append('type', 'quote');
      payload.append('serviceCategory', formState.serviceCategory);
      payload.append('fullName', formState.fullName.trim());
      payload.append('companyName', formState.companyName.trim());
      payload.append('email', formState.email.trim());
      payload.append('country', formState.country.trim());
      payload.append('phone', formState.phone.trim());
      const selectedProd = catalogProducts.find((p) => p._id === formState.productId);
      if (formState.productId && !selectedProd?.isDemo && UUID_OR_INT_REGEX.test(String(formState.productId))) {
        payload.append('product', formState.productId);
      }
      payload.append('productName', formState.productName.trim());
      payload.append('casNumber', formState.casNumber.trim());
      payload.append('requiredQuantity', formState.requiredQuantity.trim());
      payload.append('targetPurity', formState.targetPurity.trim());
      payload.append('projectRequirements', formState.projectRequirements.trim());
      payload.append('ndaRequested', String(formState.ndaRequested));
      payload.append('privacyConsent', 'true');
      payload.append('website', formState.website);
      payload.append('language', currentLang);
      if (attachment) payload.append('attachment', attachment);

      const { data } = await api.post('/inquiries', payload);
      setFeedback({
        type: 'success',
        text: t('forms.successMessage', { ref: data.inquiry?.inquiryNumber || '' })
      });
      setFormState({
        serviceCategory: '',
        fullName: '',
        companyName: '',
        email: '',
        country: '',
        phone: '',
        productId: '',
        productName: '',
        casNumber: '',
        requiredQuantity: '',
        targetPurity: '',
        projectRequirements: '',
        ndaRequested: false,
        privacyConsent: false,
        website: ''
      });
      setAttachment(null);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || t('forms.errorFallback')
      });
    } finally {
      setSubmitting(false);
    }
  };

  const guidanceItems = t('pages.quote.guidanceItems', { returnObjects: true }) || [];

  return (
    <>
      <SeoHead title={t('pages.quote.bannerTitle')} description={t('pages.quote.bannerSubtitle')} />

      <section className="bg-[#1B2A41] py-12 text-white">
        <div className="container-corporate">
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">{t('pages.quote.bannerTitle')}</h1>
          <div className="mt-2.5 h-[2px] w-12 bg-[#C62828]" aria-hidden="true" />
          <p className="mt-2.5 max-w-2xl text-sm text-[#D5DAE3]">{t('pages.quote.bannerSubtitle')}</p>
        </div>
      </section>

      <section className="bg-[#F1F4F8] py-14">
        <div className="container-corporate grid gap-8 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-8">
            <div className="card-corporate p-5 sm:p-8">
              <h2 className="section-heading-bar mb-6 font-display text-xl font-bold text-[#1F2430]">
                {t('pages.quote.formTitle')}
              </h2>

              <form onSubmit={handleSubmit} className="space-y-4">
                {feedback && (
                  <div
                    className={`flex items-start gap-2 rounded border px-4 py-3 text-sm ${
                      feedback.type === 'success'
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                        : 'border-red-300 bg-red-50 text-red-800'
                    }`}
                  >
                    {feedback.type === 'success' && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />}
                    <span>{feedback.text}</span>
                  </div>
                )}

                {/* Honeypot anti-spam field */}
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="quote-website">Website</label>
                  <input
                    id="quote-website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={formState.website}
                    onChange={(e) => setFormState({ ...formState, website: e.target.value })}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1F2430]">
                    {t('forms.serviceDivision')} *
                  </label>
                  <select
                    required
                    value={formState.serviceCategory}
                    onChange={(e) => setFormState({ ...formState, serviceCategory: e.target.value })}
                    className="input-corporate"
                  >
                    <option value="">{t('forms.selectServiceDivision')}</option>
                    {SERVICE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#1F2430]">
                      {t('forms.fullName')} *
                    </label>
                    <input
                      type="text"
                      required
                      value={formState.fullName}
                      onChange={(e) => setFormState({ ...formState, fullName: e.target.value })}
                      className="input-corporate"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#1F2430]">
                      {t('forms.companyName')} *
                    </label>
                    <input
                      type="text"
                      required
                      value={formState.companyName}
                      onChange={(e) => setFormState({ ...formState, companyName: e.target.value })}
                      className="input-corporate"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#1F2430]">
                      {t('forms.businessEmail')} *
                    </label>
                    <input
                      type="email"
                      required
                      value={formState.email}
                      onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                      className="input-corporate"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#1F2430]">
                      {t('forms.country')} *
                    </label>
                    <input
                      type="text"
                      required
                      value={formState.country}
                      onChange={(e) => setFormState({ ...formState, country: e.target.value })}
                      className="input-corporate"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#1F2430]">
                      {t('forms.selectProduct')}
                    </label>
                    <select value={formState.productId} onChange={handleProductSelect} className="input-corporate">
                      <option value="">— Custom Synthesis / Unlisted Compound —</option>
                      {catalogProducts.map((p) => (
                        <option key={p._id} value={p._id}>
                          {p.sku} — {getLocalizedValue(p.translations, currentLang, 'name')}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#1F2430]">
                      CAS Number (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g., 1234-56-7"
                      value={formState.casNumber}
                      onChange={(e) => setFormState({ ...formState, casNumber: e.target.value })}
                      className="input-corporate"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1F2430]">
                    Product Name or Chemical Structure *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Enter product name, SMILES, IUPAC name, or reference code"
                    value={formState.productName}
                    onChange={(e) => setFormState({ ...formState, productName: e.target.value })}
                    className="input-corporate"
                  />
                </div>

                {(() => {
                  const selectedProd = catalogProducts.find((p) => p._id === formState.productId);
                  const packs = Array.isArray(selectedProd?.packSizes)
                    ? selectedProd.packSizes.filter(Boolean)
                    : [];
                  if (packs.length === 0) return null;
                  return (
                    <div className="rounded border border-[#D4DBE4] bg-[#F1F4F8] p-3.5">
                      <span className="mb-2 block text-xs font-semibold text-[#1B2A41]">
                        Available Pack Sizes ({selectedProd.sku})
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {packs.map((pack) => {
                          const active = selectedPackSize === pack;
                          return (
                            <button
                              key={pack}
                              type="button"
                              onClick={() => {
                                setSelectedPackSize(pack);
                                setFormState((prev) => ({ ...prev, requiredQuantity: pack }));
                              }}
                              aria-pressed={active}
                              className={`rounded border px-3 py-1 text-xs font-semibold transition-colors ${
                                active
                                  ? 'border-[#1B2A41] bg-[#1B2A41] text-white'
                                  : 'border-[#D4DBE4] bg-white text-[#1B2A41] hover:border-[#1B2A41]'
                              }`}
                            >
                              {pack}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#1F2430]">
                      Quantity *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={t('forms.quantityPlaceholder')}
                      value={formState.requiredQuantity}
                      onChange={(e) => setFormState({ ...formState, requiredQuantity: e.target.value })}
                      className="input-corporate"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#1F2430]">
                      Target Purity (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g., ≥ 95% or ≥ 98% by HPLC"
                      value={formState.targetPurity}
                      onChange={(e) => setFormState({ ...formState, targetPurity: e.target.value })}
                      className="input-corporate"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#1F2430]">
                      {t('forms.phone')} (Optional)
                    </label>
                    <input
                      type="text"
                      value={formState.phone}
                      onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                      className="input-corporate"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1F2430]">
                    Project Description *
                  </label>
                  <textarea
                    rows="4"
                    required
                    placeholder="Describe target specifications, analytical requirements, salt form, or timeline..."
                    value={formState.projectRequirements}
                    onChange={(e) => setFormState({ ...formState, projectRequirements: e.target.value })}
                    className="input-corporate"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1F2430]">
                    {t('forms.supportingFilesLabel', {
                      defaultValue: 'Supporting Files (Optional — ChemDraw .cdx/.cdxml, MOL, SDF, PDF, DOC, DOCX, PNG, JPG, WEBP up to 10 MB)'
                    })}
                  </label>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="btn-outline cursor-pointer text-xs">
                      <Paperclip className="h-3.5 w-3.5" />
                      <span>{t('forms.chooseFile')}</span>
                      <input
                        type="file"
                        className="hidden"
                        accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp,.cdx,.cdxml,.mol,.sdf"
                        onChange={handleFileChange}
                      />
                    </label>
                    {attachment && (
                      <span className="min-w-0 break-all text-xs text-[#1F2430]">
                        {attachment.name}{' '}
                        <button
                          type="button"
                          onClick={() => setAttachment(null)}
                          className="ml-2 text-[#D7262E] underline"
                        >
                          {t('forms.removeFile')}
                        </button>
                      </span>
                    )}
                  </div>
                </div>

                <div className="space-y-2.5 rounded border border-[#E2E5EB] bg-[#F4F5F7] p-4 text-xs text-[#1F2430]">
                  <label className="flex cursor-pointer items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={formState.ndaRequested}
                      onChange={(e) => setFormState({ ...formState, ndaRequested: e.target.checked })}
                      className="mt-0.5 h-4 w-4 rounded border-[#E2E5EB] text-[#D7262E] focus:ring-[#D7262E]"
                    />
                    <span>
                      <strong>{t('forms.ndaLabel')}</strong> {t('forms.ndaDesc')}
                    </span>
                  </label>

                  <label className="flex cursor-pointer items-start gap-2.5">
                    <input
                      type="checkbox"
                      required
                      checked={formState.privacyConsent}
                      onChange={(e) => setFormState({ ...formState, privacyConsent: e.target.checked })}
                      className="mt-0.5 h-4 w-4 rounded border-[#E2E5EB] text-[#D7262E] focus:ring-[#D7262E]"
                    />
                    <span>
                      {t('forms.privacyConsentPrefix')}{' '}
                      <Link to={buildPath('/privacy-policy')} className="font-semibold text-[#D7262E] underline">
                        {t('footer.privacyPolicy')}
                      </Link>
                      {t('forms.privacyConsentSuffix')} *
                    </span>
                  </label>
                </div>

                <button type="submit" disabled={submitting} className="btn-public-navy w-full px-6 py-2.5 sm:w-auto">
                  <Send className="h-4 w-4" />
                  <span>{submitting ? t('forms.submitting') : t('forms.submitQuote')}</span>
                </button>
              </form>
            </div>
          </div>

          <aside className="min-w-0 space-y-6 lg:col-span-4">
            <div className="card-corporate p-6">
              <h3 className="section-heading-bar font-display text-base font-bold text-[#1F2430]">
                {t('pages.quote.guidanceTitle')}
              </h3>
              <ul className="mt-4 space-y-3">
                {Array.isArray(guidanceItems) &&
                  guidanceItems.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm text-[#1F2430]">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#D7262E]" />
                      <span>{item}</span>
                    </li>
                  ))}
              </ul>
            </div>

            <div className="card-corporate border-l-4 border-l-[#C62828] p-5">
              <div className="flex items-start gap-2.5">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#1B2A41]" />
                <div>
                  <h4 className="font-display text-sm font-bold text-[#1F2430]">{t('pages.quote.confidentialityTitle')}</h4>
                  <p className="mt-1 text-xs leading-relaxed text-[#5B6270]">
                    {t('pages.quote.confidentialityDesc')}
                  </p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
};

export default RequestQuotePage;
