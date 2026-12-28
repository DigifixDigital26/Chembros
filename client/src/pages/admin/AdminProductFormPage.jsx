import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Save, Trash2, Upload } from 'lucide-react';
import api from '../../services/api.js';
import { resolveAssetUrl } from '../../utils/formatters.js';
import { validateCasNumber, validateMolecularFormula } from '../../utils/validators.js';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';

const emptyLangBlock = () => ({
  name: '',
  shortDescription: '',
  description: '',
  specifications: [{ label: '', value: '' }]
});

const AdminProductFormPage = () => {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [activeLangTab, setActiveLangTab] = useState('en');
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    sku: '',
    slug: '',
    category: '',
    casNumber: '',
    pubchemCid: '',
    smiles: '',
    molecularFormula: '',
    molecularWeight: '',
    whatWeOffer: '',
    purity: '',
    storageCondition: '',
    leadTime: '',
    availabilityStatus: 'made_to_order',
    packSizesText: '10 mg, 25 mg, 50 mg, 100 mg',
    price: '',
    currency: 'USD',
    showPrice: false,
    quantity: 0,
    minStockLevel: 5,
    status: 'draft',
    isFeatured: false
  });
  const [relatedProductIds, setRelatedProductIds] = useState([]);
  const [allAdminProducts, setAllAdminProducts] = useState([]);

  const [translations, setTranslations] = useState({
    en: emptyLangBlock(),
    fr: emptyLangBlock(),
    zh: emptyLangBlock()
  });

  const [existingImages, setExistingImages] = useState([]);
  const [newImages, setNewImages] = useState([]);
  const [docsState, setDocsState] = useState({
    coaDocument: { existing: null, file: null, remove: false, approved: true },
    hplcReport: { existing: null, file: null, remove: false, approved: true },
    nmrReport: { existing: null, file: null, remove: false, approved: true },
    technicalDataSheet: { existing: null, file: null, remove: false, approved: true },
    safetyDataSheet: { existing: null, file: null, remove: false, approved: true }
  });

  useEffect(() => {
    api
      .get('/admin/categories')
      .then(({ data }) => {
        const list = data.categories || [];
        setCategories(list);
        if (!isEditing && list.length > 0) {
          setForm((prev) => ({ ...prev, category: prev.category || list[0]._id }));
        }
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Unable to load product categories.');
      });

    if (!isEditing) {
      api
        .get('/admin/inventory/dashboard')
        .then(({ data }) => {
          const threshold = data?.stats?.lowStockThreshold;
          if (Number.isInteger(threshold) && threshold >= 0) {
            setForm((prev) => ({ ...prev, minStockLevel: threshold }));
          }
        })
        .catch(() => {});
    }

    api
      .get('/admin/products', { params: { limit: 100 } })
      .then(({ data }) => setAllAdminProducts(data.products || []))
      .catch(() => {});
  }, [isEditing]);

  useEffect(() => {
    if (!isEditing) return;
    setLoading(true);
    api
      .get(`/admin/products/${id}`)
      .then(({ data }) => {
        const p = data.product;
        setForm({
          sku: p.sku || '',
          slug: p.slug || '',
          category: p.category?._id || p.category || '',
          casNumber: p.casNumber || '',
          pubchemCid: p.pubchemCid !== null && p.pubchemCid !== undefined ? String(p.pubchemCid) : '',
          smiles: p.smiles || '',
          molecularFormula: p.molecularFormula || '',
          molecularWeight: p.molecularWeight || '',
          whatWeOffer: p.whatWeOffer || '',
          purity: p.purity || '',
          storageCondition: p.storageCondition || '',
          leadTime: p.leadTime || '',
          availabilityStatus: p.availabilityStatus || 'made_to_order',
          packSizesText: (p.packSizes || []).join(', '),
          price: p.price !== null && p.price !== undefined ? String(p.price) : '',
          currency: p.currency || 'USD',
          showPrice: Boolean(p.showPrice),
          quantity: p.quantity ?? 0,
          minStockLevel: p.minStockLevel ?? 5,
          status: p.status || 'draft',
          isFeatured: Boolean(p.isFeatured)
        });
        setRelatedProductIds(Array.isArray(p.relatedProductIds) ? p.relatedProductIds : []);

        const mapLang = (l) => ({
          name: p.translations?.[l]?.name || '',
          shortDescription: p.translations?.[l]?.shortDescription || '',
          description: p.translations?.[l]?.description || '',
          specifications:
            p.translations?.[l]?.specifications?.length > 0
              ? p.translations[l].specifications
              : [{ label: '', value: '' }]
        });
        setTranslations({ en: mapLang('en'), fr: mapLang('fr'), zh: mapLang('zh') });
        setExistingImages(p.images || []);
        setDocsState({
          coaDocument: { existing: p.coaDocument?.url ? p.coaDocument : null, file: null, remove: false, approved: p.coaDocument?.approved !== false },
          hplcReport: { existing: p.hplcReport?.url ? p.hplcReport : null, file: null, remove: false, approved: p.hplcReport?.approved !== false },
          nmrReport: { existing: p.nmrReport?.url ? p.nmrReport : null, file: null, remove: false, approved: p.nmrReport?.approved !== false },
          technicalDataSheet: { existing: p.technicalDataSheet?.url ? p.technicalDataSheet : null, file: null, remove: false, approved: p.technicalDataSheet?.approved !== false },
          safetyDataSheet: { existing: p.safetyDataSheet?.url ? p.safetyDataSheet : null, file: null, remove: false, approved: p.safetyDataSheet?.approved !== false }
        });
      })
      .catch(() => setError('Could not load product details.'))
      .finally(() => setLoading(false));
  }, [id, isEditing]);

  const updateLangField = (lang, field, value) => {
    setTranslations((prev) => ({
      ...prev,
      [lang]: { ...prev[lang], [field]: value }
    }));
  };

  const updateSpecRow = (lang, idx, key, value) => {
    setTranslations((prev) => {
      const specs = [...prev[lang].specifications];
      specs[idx] = { ...specs[idx], [key]: value };
      return { ...prev, [lang]: { ...prev[lang], specifications: specs } };
    });
  };

  const addSpecRow = (lang) => {
    setTranslations((prev) => ({
      ...prev,
      [lang]: {
        ...prev[lang],
        specifications: [...prev[lang].specifications, { label: '', value: '' }]
      }
    }));
  };

  const removeSpecRow = (lang, idx) => {
    setTranslations((prev) => {
      const filtered = prev[lang].specifications.filter((_, i) => i !== idx);
      return {
        ...prev,
        [lang]: {
          ...prev[lang],
          specifications: filtered.length ? filtered : [{ label: '', value: '' }]
        }
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.sku.trim()) return setError('Product SKU is required.');
    if (!translations.en.name.trim()) return setError('English product name is required.');
    if (!form.category) return setError('Please select a category.');
    const casCheck = validateCasNumber(form.casNumber);
    if (!casCheck.valid) return setError(casCheck.message);
    const formulaCheck = validateMolecularFormula(form.molecularFormula);
    if (!formulaCheck.valid) return setError(formulaCheck.message);
    if (form.pubchemCid.trim() && !/^\d+$/.test(form.pubchemCid.trim())) {
      return setError('PubChem CID must be a valid positive integer.');
    }

    setSaving(true);
    try {
      const payload = new FormData();
      payload.append('sku', form.sku.trim().toUpperCase());
      if (form.slug.trim()) payload.append('slug', form.slug.trim());
      payload.append('category', form.category);
      payload.append('casNumber', casCheck.value);
      payload.append('pubchemCid', form.pubchemCid.trim());
      payload.append('smiles', form.smiles.trim());
      payload.append('molecularFormula', formulaCheck.value);
      payload.append('molecularWeight', form.molecularWeight.trim());
      payload.append('purity', form.purity.trim());
      payload.append('storageCondition', form.storageCondition.trim());
      payload.append('leadTime', form.leadTime.trim());
      payload.append('availabilityStatus', form.availabilityStatus);
      payload.append('relatedProductIds', JSON.stringify(relatedProductIds));
      payload.append('whatWeOffer', form.whatWeOffer.trim());
      payload.append(
        'packSizes',
        JSON.stringify(
          form.packSizesText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        )
      );
      payload.append('price', form.price);
      payload.append('currency', form.currency);
      payload.append('showPrice', String(form.showPrice));
      payload.append('quantity', String(form.quantity));
      payload.append('minStockLevel', String(form.minStockLevel));
      payload.append('status', form.status);
      payload.append('isFeatured', String(form.isFeatured));
      payload.append('translations', JSON.stringify(translations));
      payload.append('existingImages', JSON.stringify(existingImages));

      for (const file of newImages) {
        payload.append('images', file);
      }
      const docKeyMap = [
        { field: 'coaDocument', removeKey: 'removeCoa', approvedKey: 'coaApproved' },
        { field: 'hplcReport', removeKey: 'removeHplc', approvedKey: 'hplcApproved' },
        { field: 'nmrReport', removeKey: 'removeNmr', approvedKey: 'nmrApproved' },
        { field: 'technicalDataSheet', removeKey: 'removeTds', approvedKey: 'tdsApproved' },
        { field: 'safetyDataSheet', removeKey: 'removeSds', approvedKey: 'sdsApproved' }
      ];
      for (const { field, removeKey, approvedKey } of docKeyMap) {
        const st = docsState[field];
        if (st.file) payload.append(field, st.file);
        if (st.remove) payload.append(removeKey, 'true');
        payload.append(approvedKey, String(st.approved));
      }

      if (isEditing) {
        await api.put(`/admin/products/${id}`, payload);
      } else {
        await api.post('/admin/products', payload);
      }
      navigate('/admin/products');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/admin/products" className="btn-outline text-xs">
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Products</span>
        </Link>
        <button type="submit" disabled={saving} className="btn-primary">
          <Save className="h-4 w-4" />
          <span>{saving ? 'Saving...' : isEditing ? 'Update Product' : 'Create Product'}</span>
        </button>
      </div>

      {error && (
        <div className="rounded border border-red-300 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Multilingual Content */}
        <div className="min-w-0 space-y-6 lg:col-span-8">
          <div className="card-corporate overflow-hidden">
            <div className="flex flex-wrap border-b border-[#E3E8ED] bg-[#F5F7F9]">
              {[
                { key: 'en', label: 'English (EN)' },
                { key: 'fr', label: 'Français (FR)' },
                { key: 'zh', label: '中文 (ZH)' }
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveLangTab(tab.key)}
                  className={`px-5 py-3 text-xs font-semibold transition-colors ${
                    activeLangTab === tab.key
                      ? 'border-b-2 border-[#183153] bg-white text-[#183153]'
                      : 'text-[#687583] hover:text-[#183153]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="space-y-4 p-5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#183153]">
                  Product Name ({activeLangTab.toUpperCase()}) {activeLangTab === 'en' ? '*' : ''}
                </label>
                <input
                  type="text"
                  required={activeLangTab === 'en'}
                  value={translations[activeLangTab].name}
                  onChange={(e) => updateLangField(activeLangTab, 'name', e.target.value)}
                  className="input-corporate"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#183153]">
                  Short Description ({activeLangTab.toUpperCase()})
                </label>
                <textarea
                  rows="2"
                  value={translations[activeLangTab].shortDescription}
                  onChange={(e) => updateLangField(activeLangTab, 'shortDescription', e.target.value)}
                  className="input-corporate"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#183153]">
                  Full Description ({activeLangTab.toUpperCase()})
                </label>
                <textarea
                  rows="4"
                  value={translations[activeLangTab].description}
                  onChange={(e) => updateLangField(activeLangTab, 'description', e.target.value)}
                  className="input-corporate"
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#183153]">
                    Technical Specifications ({activeLangTab.toUpperCase()})
                  </label>
                  <button
                    type="button"
                    onClick={() => addSpecRow(activeLangTab)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#315B85] hover:underline"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Row</span>
                  </button>
                </div>
                <div className="space-y-2">
                  {translations[activeLangTab].specifications.map((spec, idx) => (
                    <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-11">
                      <input
                        type="text"
                        placeholder="Parameter (e.g., Assay)"
                        value={spec.label}
                        onChange={(e) => updateSpecRow(activeLangTab, idx, 'label', e.target.value)}
                        className="input-corporate py-1.5 text-xs sm:col-span-5"
                      />
                      <input
                        type="text"
                        placeholder="Value (e.g., >= 98.5%)"
                        value={spec.value}
                        onChange={(e) => updateSpecRow(activeLangTab, idx, 'value', e.target.value)}
                        className="input-corporate py-1.5 text-xs sm:col-span-5"
                      />
                      <button
                        type="button"
                        onClick={() => removeSpecRow(activeLangTab, idx)}
                        className="flex min-h-[34px] items-center justify-center rounded border border-[#E3E8ED] text-red-600 hover:bg-red-50 sm:col-span-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Chemical Identifiers */}
          <div className="card-corporate p-5">
            <h2 className="section-heading-bar mb-4 text-sm font-bold uppercase tracking-wide text-[#183153]">
              Chemical Properties (Shared Across Languages)
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#183153]">CAS Number</label>
                <input
                  type="text"
                  value={form.casNumber}
                  onChange={(e) => setForm({ ...form, casNumber: e.target.value })}
                  className="input-corporate"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#183153]">PubChem CID</label>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="e.g., 2244"
                  value={form.pubchemCid}
                  onChange={(e) => setForm({ ...form, pubchemCid: e.target.value })}
                  className="input-corporate"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#183153]">Molecular Formula</label>
                <input
                  type="text"
                  value={form.molecularFormula}
                  onChange={(e) => setForm({ ...form, molecularFormula: e.target.value })}
                  className="input-corporate"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#183153]">Molecular Weight</label>
                <input
                  type="text"
                  value={form.molecularWeight}
                  onChange={(e) => setForm({ ...form, molecularWeight: e.target.value })}
                  className="input-corporate"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#183153]">Purity</label>
                <input
                  type="text"
                  placeholder="e.g., ≥ 98.0% (HPLC)"
                  value={form.purity}
                  onChange={(e) => setForm({ ...form, purity: e.target.value })}
                  className="input-corporate"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#183153]">Storage Conditions</label>
                <input
                  type="text"
                  placeholder="e.g., 2–8 °C, dry, protected from light"
                  value={form.storageCondition}
                  onChange={(e) => setForm({ ...form, storageCondition: e.target.value })}
                  className="input-corporate"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#183153]">Lead Time</label>
                <input
                  type="text"
                  placeholder="e.g., 5–7 working days"
                  value={form.leadTime}
                  onChange={(e) => setForm({ ...form, leadTime: e.target.value })}
                  className="input-corporate"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#183153]">Availability</label>
                <select
                  value={form.availabilityStatus}
                  onChange={(e) => setForm({ ...form, availabilityStatus: e.target.value })}
                  className="input-corporate"
                >
                  <option value="made_to_order">Made to Order</option>
                  <option value="in_stock">In Stock</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[#183153]">SMILES</label>
                <input
                  type="text"
                  placeholder="e.g., CC(=O)OC1=CC=CC=C1C(=O)O"
                  value={form.smiles}
                  onChange={(e) => setForm({ ...form, smiles: e.target.value })}
                  className="input-corporate font-mono text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[#183153]">What We Offer</label>
                <textarea
                  rows="4"
                  placeholder="Describe custom synthesis scale, analytical documentation (CoA, NMR, HPLC-MS), and supply options..."
                  value={form.whatWeOffer}
                  onChange={(e) => setForm({ ...form, whatWeOffer: e.target.value })}
                  className="input-corporate"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[#183153]">
                  Pack Sizes (Comma Separated)
                </label>
                <input
                  type="text"
                  value={form.packSizesText}
                  onChange={(e) => setForm({ ...form, packSizesText: e.target.value })}
                  className="input-corporate"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right: Metadata, Stock, Images & Documents */}
        <div className="min-w-0 space-y-6 lg:col-span-4">
          <div className="card-corporate space-y-4 p-5">
            <h2 className="section-heading-bar text-sm font-bold uppercase tracking-wide text-[#183153]">
              Catalog & Inventory
            </h2>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#183153]">SKU *</label>
              <input
                type="text"
                required
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })}
                className="input-corporate"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#183153]">
                URL Slug (auto-generated if blank)
              </label>
              <input
                type="text"
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                className="input-corporate"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#183153]">Category *</label>
              <select
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="input-corporate"
              >
                <option value="">Select Category</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.translations?.en?.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#183153]">Available Qty (mg)</label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: Math.max(0, Number(e.target.value) || 0) })}
                  className="input-corporate"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#183153]">Min Stock Level (mg)</label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.minStockLevel}
                  onChange={(e) => setForm({ ...form, minStockLevel: Math.max(0, Number(e.target.value) || 0) })}
                  className="input-corporate"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#183153]">Reference Price (Opt.)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className="input-corporate"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#183153]">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="input-corporate"
                >
                  <option value="active">Active (Published)</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs text-[#303B46]">
              <input
                type="checkbox"
                checked={form.showPrice}
                onChange={(e) => setForm({ ...form, showPrice: e.target.checked })}
              />
              <span>Display optional reference price on public page</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-[#303B46]">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
              />
              <span>Feature on homepage</span>
            </label>
          </div>

          {/* Product Images */}
          <div className="card-corporate space-y-3 p-5">
            <h2 className="section-heading-bar text-sm font-bold uppercase tracking-wide text-[#183153]">
              Product / Structure Images
            </h2>
            {existingImages.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {existingImages.map((img, idx) => (
                  <div key={img.url + idx} className="relative rounded border border-[#E3E8ED] bg-[#F5F7F9] p-1">
                    <img src={resolveAssetUrl(img.url)} alt="" className="h-16 w-full object-contain" />
                    <button
                      type="button"
                      onClick={() => setExistingImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute right-1 top-1 rounded bg-white p-0.5 text-red-600 shadow"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <label className="btn-outline w-full cursor-pointer justify-center text-xs">
              <Upload className="h-3.5 w-3.5" />
              <span>Select Product Images</span>
              <input
                type="file"
                multiple
                accept=".png,.jpg,.jpeg,.webp"
                className="hidden"
                onChange={(e) => setNewImages(Array.from(e.target.files || []))}
              />
            </label>
            {newImages.length > 0 && (
              <p className="text-[11px] text-[#4D8985]">{newImages.length} new image(s) staged for upload.</p>
            )}
          </div>

          {/* Scientific Documents */}
          <div className="card-corporate space-y-4 p-5">
            <h2 className="section-heading-bar text-sm font-bold uppercase tracking-wide text-[#183153]">
              Scientific Documents (PDF)
            </h2>
            {[
              { key: 'coaDocument', label: 'Certificate of Analysis (CoA)', fallbackName: 'CoA.pdf' },
              { key: 'hplcReport', label: 'HPLC Report', fallbackName: 'HPLC.pdf' },
              { key: 'nmrReport', label: 'NMR Report', fallbackName: 'NMR.pdf' },
              { key: 'technicalDataSheet', label: 'Technical Data Sheet (TDS)', fallbackName: 'TDS.pdf' },
              { key: 'safetyDataSheet', label: 'Safety Data Sheet (SDS)', fallbackName: 'SDS.pdf' }
            ].map(({ key, label, fallbackName }) => {
              const st = docsState[key];
              return (
                <div key={key} className="space-y-1.5 border-b border-[#E3E8ED] pb-3 last:border-b-0 last:pb-0">
                  <label className="block text-xs font-semibold text-[#183153]">{label}</label>
                  {st.existing && !st.remove && (
                    <div className="flex items-center justify-between rounded bg-[#F5F7F9] px-2.5 py-1.5 text-[11px]">
                      <span className="truncate">{st.existing.filename || fallbackName}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setDocsState((prev) => ({ ...prev, [key]: { ...prev[key], remove: true, file: null } }))
                        }
                        className="text-red-600 underline"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                  <input
                    type="file"
                    accept=".pdf"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      setDocsState((prev) => ({ ...prev, [key]: { ...prev[key], file, remove: false } }));
                    }}
                    className="block w-full text-xs text-[#687583]"
                  />
                  <label className="flex items-center gap-2 text-[11px] text-[#5B6270]">
                    <input
                      type="checkbox"
                      checked={st.approved}
                      onChange={(e) =>
                        setDocsState((prev) => ({
                          ...prev,
                          [key]: { ...prev[key], approved: e.target.checked }
                        }))
                      }
                    />
                    <span>Approved for public download</span>
                  </label>
                </div>
              );
            })}
          </div>

          {/* Related Products */}
          {allAdminProducts.length > 0 && (
            <div className="card-corporate space-y-3 p-5">
              <h2 className="section-heading-bar text-sm font-bold uppercase tracking-wide text-[#183153]">
                Related Products (Optional)
              </h2>
              <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1 text-xs">
                {allAdminProducts
                  .filter((p) => String(p._id) !== String(id))
                  .map((p) => {
                    const checked = relatedProductIds.includes(p._id);
                    return (
                      <label key={p._id} className="flex items-center gap-2 text-[#303B46]">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setRelatedProductIds((prev) => [...prev, p._id].slice(0, 10));
                            } else {
                              setRelatedProductIds((prev) => prev.filter((rid) => rid !== p._id));
                            }
                          }}
                        />
                        <span className="truncate">
                          {p.translations?.en?.name || p.sku} ({p.sku})
                        </span>
                      </label>
                    );
                  })}
              </div>
            </div>
          )}
        </div>
      </div>
    </form>
  );
};

export default AdminProductFormPage;
