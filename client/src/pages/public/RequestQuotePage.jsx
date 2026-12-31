import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, Paperclip, Send, ShieldCheck } from 'lucide-react';
import api from '../../services/api.js';
import { useLocalizedPath } from '../../hooks/useLocalizedPath.js';
import { useCompanyContact } from '../../hooks/usePublicInfo.js';
import { getLocalizedValue } from '../../utils/formatters.js';
import { DIVISIONS } from '../../data/divisionsData.js';
import SeoHead from '../../components/common/SeoHead.jsx';

const SERVICE_CATEGORIES = [
  ...DIVISIONS.map((d) => d.serviceCategoryValue),
  'Research and development',
  'Formulation and product development',
  'Product Catalogue / Reference Standards'
];

const QUOTE_TIPS = [
  'Product name, catalogue SKU, CAS number, or chemical structure',
  'Target quantity (mg, g, or larger development scale)',
  'Agreed analytical characterisation and purity requirements',
  'Required delivery timeline or salt/functional handle details'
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
const UUID_OR_INT_REGEX =
  /^(?:[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}|[1-9]\d{0,18})$/i;

const RequestQuotePage = () => {
  const { t } = useTranslation();
  const { currentLang, buildPath } = useLocalizedPath();
  const { email: contactEmail } = useCompanyContact();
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
    message: '',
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
      .then(async ({ data }) => {
        const dbList = [...(data.products || [])];
        if (productParam && !dbList.some((p) => [p.slug, p.sku, p._id].includes(productParam))) {
          const detail = await api.get('/products/slug/' + encodeURIComponent(productParam)).catch(() => null);
          if (detail?.data?.product) dbList.unshift(detail.data.product);
        }
        setCatalogProducts(dbList);
        if (productParam) {
          const match = dbList.find(
            (p) => p.slug === productParam || p._id === productParam || p.sku === productParam
          );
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
      setFeedback({ type: 'error', text: t('forms.validation.fileTypeInvalid') });
      e.target.value = '';
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setFeedback({ type: 'error', text: t('forms.validation.fileSizeExceeded') });
      e.target.value = '';
      return;
    }
    setFeedback(null);
    setAttachment(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setFeedback(null);

    if (!formState.fullName.trim()) {
      return setFeedback({ type: 'error', text: t('forms.validation.fullNameRequired') });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(formState.email.trim())) {
      return setFeedback({ type: 'error', text: t('forms.validation.emailInvalid') });
    }
    if (
      formState.phone.trim() &&
      (!/^\+?[\d ().-]+$/.test(formState.phone.trim()) ||
        !/^\d{7,15}$/.test(formState.phone.trim().replace(/\D/g, '')))
    ) {
      return setFeedback({
        type: 'error',
        text: 'Please enter a valid phone number with 7 to 15 digits.'
      });
    }
    if (!formState.requiredQuantity.trim()) {
      return setFeedback({ type: 'error', text: t('forms.validation.quantityRequired') });
    }
    if (!formState.projectRequirements.trim()) {
      return setFeedback({ type: 'error', text: t('forms.validation.requirementsRequired') });
    }
    if (!formState.privacyConsent) {
      return setFeedback({ type: 'error', text: t('forms.validation.privacyRequired') });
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
      payload.append(
        'productName',
        formState.productName.trim() || formState.serviceCategory || 'Custom Synthesis Inquiry'
      );
      payload.append('casNumber', formState.casNumber.trim());
      payload.append('requiredQuantity', formState.requiredQuantity.trim());
      payload.append('targetPurity', formState.targetPurity.trim());
      payload.append('projectRequirements', formState.projectRequirements.trim());
      payload.append('message', formState.message.trim());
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
        message: '',
        ndaRequested: false,
        privacyConsent: false,
        website: ''
      });
      setSelectedPackSize('');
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

  return (
    <>
      <SeoHead
        title="Request a Quote | Chembros Pharma"
        description="Tell us about the structure, quantity and timeline. A chemist will review it and reply with questions or a proposal."
      />

      <div className="design forms">
        <section className="banner">
          <div className="wrap">
            <h1>Request a Quote</h1>
            <p>
              Tell us about the structure, quantity and timeline. A chemist will review it and reply with questions or a
              proposal.
            </p>
          </div>
        </section>
        <section className="light">
          <div className="wrap section formgrid">
            <div className="min-w-0">
              <div className="panel">
                <h2 className="relative border-b border-[#dae2e9] pb-3.5 text-xl font-bold text-[#14283f] after:absolute after:bottom-[-1px] after:left-0 after:h-[2px] after:w-14 after:bg-[#c71139]">
                  Quotation &amp; Custom Synthesis Form
                </h2>

                <form onSubmit={handleSubmit} className="space-y-4" onInput={() => setFeedback(null)}>
                  {feedback && (
                    <div
                      role={feedback.type === 'error' ? 'alert' : 'status'}
                      className={`flex items-start gap-2 rounded border px-4 py-3 text-sm ${
                        feedback.type === 'success'
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                          : 'border-red-300 bg-red-50 text-red-800'
                      }`}
                    >
                      {feedback.type === 'success' && (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      )}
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
                    <label className="mb-1 block text-xs font-semibold text-[#14283f]">Service</label>
                    <select
                      value={formState.serviceCategory}
                      onChange={(e) => setFormState({ ...formState, serviceCategory: e.target.value })}
                    >
                      <option value="">Select a service division...</option>
                      {SERVICE_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#14283f]">Country</label>
                    <input
                      type="text"
                      value={formState.country}
                      onChange={(e) => setFormState({ ...formState, country: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#14283f]">CAS</label>
                    <input
                      type="text"
                      value={formState.casNumber}
                      onChange={(e) => setFormState({ ...formState, casNumber: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#14283f]">Target purity</label>
                    <input
                      type="text"
                      value={formState.targetPurity}
                      onChange={(e) => setFormState({ ...formState, targetPurity: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#14283f]">
                      <input
                        type="checkbox"
                        checked={formState.ndaRequested}
                        onChange={(e) => setFormState({ ...formState, ndaRequested: e.target.checked })}
                        className="h-4 w-4 accent-[#c71139]"
                      />
                      <span>NDA</span>
                    </label>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#14283f]">Full Name *</label>
                      <input
                        type="text"
                        required
                        value={formState.fullName}
                        onChange={(e) => setFormState({ ...formState, fullName: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#14283f]">
                        Company / Organisation
                      </label>
                      <input
                        type="text"
                        value={formState.companyName}
                        onChange={(e) => setFormState({ ...formState, companyName: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#14283f]">Business Email *</label>
                      <input
                        type="email"
                        required
                        value={formState.email}
                        onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#14283f]">
                        Phone Number (Optional)
                      </label>
                      <input
                        type="tel"
                        value={formState.phone}
                        onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#14283f]">
                        Select a catalogue compound (or specify custom below)
                      </label>
                      <select value={formState.productId} onChange={handleProductSelect}>
                        <option value="">—</option>
                        {catalogProducts.map((p) => (
                          <option key={p._id} value={p._id}>
                            {p.sku} — {getLocalizedValue(p.translations, currentLang, 'name')}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#14283f]">Required Quantity *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g., 25 mg, 1 g, 50 g"
                        value={formState.requiredQuantity}
                        onChange={(e) => setFormState({ ...formState, requiredQuantity: e.target.value })}
                      />
                    </div>
                  </div>

                  {(() => {
                    const selectedProd = catalogProducts.find((p) => p._id === formState.productId);
                    const packs = Array.isArray(selectedProd?.packSizes)
                      ? selectedProd.packSizes.filter(Boolean)
                      : [];
                    if (packs.length === 0) return null;
                    return (
                      <div className="rounded border border-[#dae2e9] bg-[#f2f6f9] p-3.5">
                        <span className="mb-2 block text-xs font-semibold text-[#14283f]">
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
                                className={`chip ${active ? 'active' : ''}`}
                              >
                                {pack}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#14283f]">
                      Or specify custom structure, CAS number, or service division
                    </label>
                    <input
                      type="text"
                      value={formState.productName}
                      onChange={(e) => setFormState({ ...formState, productName: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#14283f]">
                      Project Description / Specifications *
                    </label>
                    <textarea
                      rows="4"
                      required
                      value={formState.projectRequirements}
                      onChange={(e) => setFormState({ ...formState, projectRequirements: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#14283f]">
                      Additional Notes (e.g., NDA request)
                    </label>
                    <textarea
                      rows="3"
                      value={formState.message}
                      onChange={(e) => setFormState({ ...formState, message: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#14283f]">
                      Supporting Files (Optional — Structure PDF, DOCX, PNG/JPG up to 10MB)
                    </label>
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded border border-[#cfd9e3] bg-white px-4 py-2 text-xs font-semibold text-[#14283f] hover:border-[#14283f]">
                        <Paperclip className="h-3.5 w-3.5" />
                        <span>Choose File</span>
                        <input
                          type="file"
                          className="hidden"
                          accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp,.cdx,.cdxml,.mol,.sdf"
                          onChange={handleFileChange}
                        />
                      </label>
                      {attachment && (
                        <span className="min-w-0 break-all text-xs text-[#14283f]">
                          {attachment.name}{' '}
                          <button
                            type="button"
                            onClick={() => setAttachment(null)}
                            className="ml-2 text-[#c71139] underline"
                          >
                            Remove
                          </button>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1 text-xs text-[#14283f]">
                    <input
                      id="quote-privacy"
                      type="checkbox"
                      required
                      checked={formState.privacyConsent}
                      onChange={(e) => setFormState({ ...formState, privacyConsent: e.target.checked })}
                      className="h-4 w-4 accent-[#c71139]"
                    />
                    <label htmlFor="quote-privacy" className="!m-0 cursor-pointer">
                      <Link to={buildPath('/privacy-policy')} className="underline text-[#14283f]">
                        Privacy &amp; Confidentiality
                      </Link>
                    </label>
                  </div>

                  <button type="submit" disabled={submitting} className="btn px-6 py-2.5">
                    <Send className="h-4 w-4" />
                    <span>{submitting ? t('forms.submitting') : 'Submit Quote Request'}</span>
                  </button>
                </form>
              </div>
            </div>

            <aside className="min-w-0 space-y-6">
              <div className="panel">
                <h3 className="relative border-b border-[#dae2e9] pb-3.5 text-base font-bold text-[#14283f] after:absolute after:bottom-[-1px] after:left-0 after:h-[2px] after:w-14 after:bg-[#c71139]">
                  What Helps Us Quote Faster
                </h3>
                <ul className="space-y-3">
                  {QUOTE_TIPS.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm text-[#51657a]">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#c71139]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="panel">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#c71139]" />
                  <div>
                    <h4 className="text-sm font-bold text-[#14283f]">Confidentiality &amp; Direct Review</h4>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#51657a]">
                      Structures, routes and project specifications are treated in confidence; mutual NDAs are available
                      on request.
                    </p>
                    <a
                      href={`mailto:${contactEmail}`}
                      className="mt-2 inline-block text-xs font-medium text-[#c71139] hover:underline"
                    >
                      {contactEmail}
                    </a>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </section>
      </div>
    </>
  );
};

export default RequestQuotePage;
