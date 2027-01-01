import { getSupabase } from '../config/db.js';
import { computeStockStatus, getDefaultLowStockThreshold } from '../utils/stock.js';
import { mapSupabaseError } from '../utils/validators.js';
import categoryRepository from './categoryRepository.js';

const PRODUCT_WITH_CATEGORY = '*, categoryObj:Category(id, slug, translations)';

const parseJsonSafe = (val, fallback) => {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'object') return val;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return fallback;
    try {
      return JSON.parse(trimmed);
    } catch {
      return fallback;
    }
  }
  return fallback;
};

const normalizeProduct = (row) => {
  if (!row) return null;
  const cat = row.categoryObj
    ? {
        id: row.categoryObj.id,
        _id: row.categoryObj.id,
        slug: row.categoryObj.slug,
        translations: row.categoryObj.translations
      }
    : row.category_id;

  return {
    id: row.id,
    _id: row.id,
    sku: row.sku,
    slug: row.slug,
    category: cat,
    translations: row.translations || {
      en: { name: '', shortDescription: '', description: '', specifications: [] },
      fr: { name: '', shortDescription: '', description: '', specifications: [] },
      zh: { name: '', shortDescription: '', description: '', specifications: [] }
    },
    casNumber: row.cas_number || '',
    pubchemCid: row.pubchem_cid ?? null,
    smiles: row.smiles || '',
    molecularFormula: row.molecular_formula || '',
    molecularWeight: row.molecular_weight || '',
    whatWeOffer: row.what_we_offer || '',
    purity: row.purity || '',
    appearance: row.appearance || '',
    storageCondition: row.storage_condition || '',
    packSizes: Array.isArray(row.pack_sizes) ? row.pack_sizes : ['10 mg', '25 mg', '50 mg', '100 mg'],
    images: Array.isArray(row.images) ? row.images : [],
    price: row.price !== null && row.price !== undefined ? Number(row.price) : null,
    currency: row.currency || 'USD',
    showPrice: Boolean(row.show_price),
    quantity: Number(row.quantity ?? 0),
    minStockLevel: Number(row.min_stock_level ?? getDefaultLowStockThreshold()),
    stockStatus: row.stock_status || computeStockStatus(row.quantity, row.min_stock_level),
    technicalDataSheet: parseJsonSafe(row.technical_data_sheet, {}),
    safetyDataSheet: parseJsonSafe(row.safety_data_sheet, {}),
    coaDocument: parseJsonSafe(row.coa_document, {}),
    hplcReport: parseJsonSafe(row.hplc_report, {}),
    nmrReport: parseJsonSafe(row.nmr_report, {}),
    availabilityStatus: row.availability_status || (Number(row.quantity ?? 0) > 0 ? 'in_stock' : 'made_to_order'),
    leadTime: row.lead_time || '',
    relatedProductIds: (() => {
      const parsed = parseJsonSafe(row.related_product_ids, []);
      return Array.isArray(parsed) ? parsed : [];
    })(),
    status: row.status || 'draft',
    isFeatured: Boolean(row.is_featured),
    createdBy: row.created_by || null,
    updatedBy: row.updated_by || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
};

const toDbPayload = (data = {}) => {
  const mapped = {};
  if (data.sku !== undefined) mapped.sku = data.sku;
  if (data.slug !== undefined) mapped.slug = data.slug;
  if (data.category !== undefined) mapped.category_id = data.category;
  if (data.translations !== undefined) mapped.translations = data.translations;
  if (data.casNumber !== undefined) mapped.cas_number = data.casNumber;
  if (data.pubchemCid !== undefined) mapped.pubchem_cid = data.pubchemCid === '' ? null : data.pubchemCid;
  if (data.smiles !== undefined) mapped.smiles = data.smiles;
  if (data.molecularFormula !== undefined) mapped.molecular_formula = data.molecularFormula;
  if (data.molecularWeight !== undefined) mapped.molecular_weight = data.molecularWeight;
  if (data.whatWeOffer !== undefined) mapped.what_we_offer = data.whatWeOffer;
  if (data.purity !== undefined) mapped.purity = data.purity;
  if (data.appearance !== undefined) mapped.appearance = data.appearance;
  if (data.storageCondition !== undefined) mapped.storage_condition = data.storageCondition;
  if (data.packSizes !== undefined) mapped.pack_sizes = data.packSizes;
  if (data.images !== undefined) mapped.images = data.images;
  if (data.price !== undefined) mapped.price = data.price === '' ? null : data.price;
  if (data.currency !== undefined) mapped.currency = data.currency;
  if (data.showPrice !== undefined) mapped.show_price = Boolean(data.showPrice);
  if (data.quantity !== undefined) mapped.quantity = data.quantity;
  if (data.minStockLevel !== undefined) mapped.min_stock_level = data.minStockLevel;
  if (data.stockStatus !== undefined) mapped.stock_status = data.stockStatus;
  if (data.technicalDataSheet !== undefined) mapped.technical_data_sheet = data.technicalDataSheet;
  if (data.safetyDataSheet !== undefined) mapped.safety_data_sheet = data.safetyDataSheet;
  if (data.coaDocument !== undefined) mapped.coa_document = data.coaDocument;
  if (data.hplcReport !== undefined) mapped.hplc_report = data.hplcReport;
  if (data.nmrReport !== undefined) mapped.nmr_report = data.nmrReport;
  if (data.availabilityStatus !== undefined) mapped.availability_status = data.availabilityStatus;
  if (data.leadTime !== undefined) mapped.lead_time = data.leadTime;
  if (data.relatedProductIds !== undefined) mapped.related_product_ids = data.relatedProductIds;
  if (data.status !== undefined) mapped.status = data.status;
  if (data.isFeatured !== undefined) mapped.is_featured = Boolean(data.isFeatured);
  if (data.createdBy !== undefined) mapped.created_by = data.createdBy;
  if (data.updatedBy !== undefined) mapped.updated_by = data.updatedBy;
  return mapped;
};

const applyProductSearch = (query, searchTerm, matchingCategoryIds = [], { includeDescriptions = false } = {}) => {
  const pattern = `%${searchTerm}%`;
  const orParts = [
    `sku.ilike.${pattern}`,
    `cas_number.ilike.${pattern}`,
    `molecular_formula.ilike.${pattern}`,
    `molecular_weight.ilike.${pattern}`,
    `what_we_offer.ilike.${pattern}`,
    `translations->en->>name.ilike.${pattern}`,
    `translations->fr->>name.ilike.${pattern}`,
    `translations->zh->>name.ilike.${pattern}`
  ];

  if (includeDescriptions) {
    orParts.push(
      `translations->en->>shortDescription.ilike.${pattern}`,
      `translations->fr->>shortDescription.ilike.${pattern}`,
      `translations->zh->>shortDescription.ilike.${pattern}`,
      `translations->en->>description.ilike.${pattern}`,
      `translations->fr->>description.ilike.${pattern}`,
      `translations->zh->>description.ilike.${pattern}`
    );
  }

  if (/^\d{1,15}$/.test(searchTerm)) {
    const cidNum = Number(searchTerm);
    if (Number.isSafeInteger(cidNum) && cidNum > 0) {
      orParts.push(`pubchem_cid.eq.${cidNum}`);
    }
  }

  if (matchingCategoryIds.length > 0) {
    orParts.push(`category_id.in.(${matchingCategoryIds.join(',')})`);
  }

  return query.or(orParts.join(','));
};

// Use the exact count so a custom PostgREST row cap cannot silently truncate results.
async function productRows(fields, activeOnly) {
  const items = [];
  for (;;) {
    let query = getSupabase().from('Product').select(fields, { count: 'exact' });
    if (activeOnly) query = query.eq('status', 'active');
    const { data, error, count } = await query.order('id').range(items.length, items.length + 499);
    if (error) throw mapSupabaseError(error, 'Failed to load product records.');
    items.push(...data);
    if (!data.length || (count == null ? data.length < 500 : items.length >= count)) return items;
  }
}

const productRepository = {
  async countByCategory({ activeOnly = false } = {}) {
    const data = await productRows('category_id', activeOnly);

    const map = new Map();
    for (const row of data || []) {
      const key = String(row.category_id);
      map.set(key, (map.get(key) || 0) + 1);
    }
    return map;
  },

  async countForCategory(categoryId) {
    const { count, error } = await getSupabase()
      .from('Product')
      .select('id', { count: 'exact', head: true })
      .eq('category_id', categoryId);

    if (error) throw mapSupabaseError(error, 'Failed to count category products.');
    return count || 0;
  },

  async getLetterCounts({ categoryId, stockStatus, featured = false, search, lang = 'en' } = {}) {
    const safeLang = ['en', 'fr', 'zh'].includes(lang) ? lang : 'en';
    let matchingCategoryIds = [];
    if (search) {
      matchingCategoryIds = await categoryRepository.findIdsByNameSearch(search, { activeOnly: true });
    }

    const selectFields =
      safeLang === 'en'
        ? 'name_en:translations->en->>name'
        : `name_lang:translations->${safeLang}->>name, name_en:translations->en->>name`;

    let query = getSupabase()
      .from('Product')
      .select(selectFields)
      .eq('status', 'active');

    if (categoryId) query = query.eq('category_id', categoryId);
    if (stockStatus) query = query.eq('stock_status', stockStatus);
    if (featured) query = query.eq('is_featured', true);
    if (search) {
      query = applyProductSearch(query, search, matchingCategoryIds, { includeDescriptions: true });
    }

    const { data, error } = await query;
    if (error) throw mapSupabaseError(error, 'Failed to compute alphabetical product counts.');

    const counts = {};
    for (let code = 65; code <= 90; code += 1) {
      counts[String.fromCharCode(code)] = 0;
    }

    let total = 0;
    for (const row of data || []) {
      total += 1;
      const name = String(row.name_lang || row.name_en || '').trim();
      const first = name.charAt(0).toUpperCase();
      if (first >= 'A' && first <= 'Z') {
        counts[first] = (counts[first] || 0) + 1;
      }
    }

    return { counts, total };
  },

  async findPublic({
    page = 1,
    limit = 15,
    categoryId,
    stockStatus,
    featured = false,
    letter,
    search,
    sort = 'newest',
    lang = 'en'
  } = {}) {
    const safeLang = ['en', 'fr', 'zh'].includes(lang) ? lang : 'en';
    let matchingCategoryIds = [];
    if (search) {
      matchingCategoryIds = await categoryRepository.findIdsByNameSearch(search, { activeOnly: true });
    }

    let query = getSupabase()
      .from('Product')
      .select(PRODUCT_WITH_CATEGORY, { count: 'exact' })
      .eq('status', 'active');

    if (categoryId) query = query.eq('category_id', categoryId);
    if (stockStatus) query = query.eq('stock_status', stockStatus);
    if (featured) query = query.eq('is_featured', true);
    if (letter) query = query.ilike(`translations->${safeLang}->>name`, `${letter}%`);
    if (search) {
      query = applyProductSearch(query, search, matchingCategoryIds, { includeDescriptions: true });
    }

    switch (sort) {
      case 'name_asc':
        query = query.order(`translations->${safeLang}->>name`, { ascending: true });
        break;
      case 'name_desc':
        query = query.order(`translations->${safeLang}->>name`, { ascending: false });
        break;
      case 'availability':
        query = query.order('stock_status', { ascending: true }).order('quantity', { ascending: false });
        break;
      case 'created_desc':
        query = query.order('created_at', { ascending: false });
        break;
      case 'newest':
      default:
        query = query.order('is_featured', { ascending: false }).order('created_at', { ascending: false });
        break;
    }

    const from = (page - 1) * limit;
    const to = from + limit - 1;
    const { data, count, error } = await query.range(from, to);
    if (error) throw mapSupabaseError(error, 'Failed to load products.');

    return {
      products: (data || []).map(normalizeProduct),
      total: count || 0
    };
  },

  async findAdmin({ page = 1, limit = 15, status, stockStatus, categoryId, search } = {}) {
    let matchingCategoryIds = [];
    if (search) {
      matchingCategoryIds = await categoryRepository.findIdsByNameSearch(search, { activeOnly: false });
    }

    let query = getSupabase()
      .from('Product')
      .select(PRODUCT_WITH_CATEGORY, { count: 'exact' });

    if (status) query = query.eq('status', status);
    if (stockStatus) query = query.eq('stock_status', stockStatus);
    if (categoryId) query = query.eq('category_id', categoryId);
    if (search) {
      query = applyProductSearch(query, search, matchingCategoryIds, { includeDescriptions: false });
    }

    const from = (page - 1) * limit;
    const to = from + limit - 1;
    const { data, count, error } = await query
      .order('updated_at', { ascending: false })
      .range(from, to);

    if (error) throw mapSupabaseError(error, 'Failed to load admin products.');

    return {
      products: (data || []).map(normalizeProduct),
      total: count || 0
    };
  },

  async findById(id, { activeOnly = false } = {}) {
    if (id === undefined || id === null || id === '') return null;
    let query = getSupabase()
      .from('Product')
      .select(PRODUCT_WITH_CATEGORY)
      .eq('id', id);

    if (activeOnly) query = query.eq('status', 'active');

    const { data, error } = await query.maybeSingle();
    if (error) throw mapSupabaseError(error, 'Failed to load product.');
    return normalizeProduct(data);
  },

  async findBySlug(slug, { activeOnly = false } = {}) {
    const normalized = String(slug || '').toLowerCase().trim();
    if (!normalized) return null;

    let query = getSupabase()
      .from('Product')
      .select(PRODUCT_WITH_CATEGORY)
      .eq('slug', normalized);

    if (activeOnly) query = query.eq('status', 'active');

    const { data, error } = await query.maybeSingle();
    if (error) throw mapSupabaseError(error, 'Failed to load product.');
    return normalizeProduct(data);
  },

  async findRelatedActive(excludeId, categoryId, limit = 4, explicitIds = []) {
    const collected = [];
    const seen = new Set([String(excludeId)]);

    if (Array.isArray(explicitIds) && explicitIds.length > 0) {
      const cleanIds = explicitIds.filter((id) => id && !seen.has(String(id))).slice(0, limit);
      if (cleanIds.length > 0) {
        const { data: explicitData, error: explicitErr } = await getSupabase()
          .from('Product')
          .select(PRODUCT_WITH_CATEGORY)
          .in('id', cleanIds)
          .eq('status', 'active')
          .limit(limit);
        if (!explicitErr && explicitData) {
          for (const row of explicitData) {
            if (!seen.has(String(row.id))) {
              seen.add(String(row.id));
              collected.push(normalizeProduct(row));
            }
          }
        }
      }
    }

    if (collected.length < limit && categoryId) {
      const remaining = limit - collected.length;
      const { data, error } = await getSupabase()
        .from('Product')
        .select(PRODUCT_WITH_CATEGORY)
        .eq('category_id', categoryId)
        .eq('status', 'active')
        .neq('id', excludeId)
        .limit(remaining + collected.length);

      if (error) throw mapSupabaseError(error, 'Failed to load related products.');
      for (const row of data || []) {
        if (!seen.has(String(row.id)) && collected.length < limit) {
          seen.add(String(row.id));
          collected.push(normalizeProduct(row));
        }
      }
    }

    return collected;
  },

  async isPublicDocument(url) {
    const columns = ['technical_data_sheet', 'safety_data_sheet', 'coa_document', 'hplc_report', 'nmr_report'];
    // The upload route accepts only generated filenames, never arbitrary filter syntax.
    if (!/^\/uploads\/products\/documents\/[\w.-]+\.pdf$/.test(url)) return false;
    const { data, error } = await getSupabase().from('Product')
      .select(columns.join(',')).eq('status', 'active')
      .or(columns.map((column) => column + '->>url.eq.' + url).join(','));
    if (error) throw mapSupabaseError(error);
    return data.some((row) => columns.some((column) =>
      row[column]?.url === url && row[column].approved !== false));
  },

  async findPublishedForSitemap() {
    return productRows('slug, updatedAt:updated_at, categoryId:category_id', true);
  },

  async findAllForStockStats() {
    const data = await productRows('quantity, min_stock_level');
    return data.map((row) => ({
      quantity: row.quantity,
      minStockLevel: row.min_stock_level
    }));
  },

  async findRecent(limit = 5) {
    const { data, error } = await getSupabase()
      .from('Product')
      .select(PRODUCT_WITH_CATEGORY)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw mapSupabaseError(error, 'Failed to load recent products.');
    return (data || []).map(normalizeProduct);
  },

  async findInventory({ page = 1, limit = 20, stockStatus, search } = {}) {
    let query = getSupabase()
      .from('Product')
      .select(PRODUCT_WITH_CATEGORY, { count: 'exact' });

    if (stockStatus) query = query.eq('stock_status', stockStatus);
    if (search) {
      query = applyProductSearch(query, search, [], { includeDescriptions: false });
    }

    const from = (page - 1) * limit;
    const to = from + limit - 1;
    const { data, count, error } = await query
      .order('stock_status', { ascending: false })
      .order('updated_at', { ascending: false })
      .range(from, to);

    if (error) throw mapSupabaseError(error, 'Failed to load inventory list.');

    return {
      items: (data || []).map(normalizeProduct),
      total: count || 0
    };
  },

  async create(payload) {
    const stockStatus = computeStockStatus(payload.quantity, payload.minStockLevel);
    const dbPayload = toDbPayload({ ...payload, stockStatus });
    const { data, error } = await getSupabase()
      .from('Product')
      .insert(dbPayload)
      .select(PRODUCT_WITH_CATEGORY)
      .single();

    if (error) throw mapSupabaseError(error, 'Failed to create product.');
    return normalizeProduct(data);
  },

  async updateById(id, updates) {
    const nextUpdates = { ...updates };
    if (nextUpdates.quantity !== undefined || nextUpdates.minStockLevel !== undefined) {
      const existing = await this.findById(id);
      if (!existing) return null;
      const nextQty = nextUpdates.quantity !== undefined ? nextUpdates.quantity : existing.quantity;
      const nextMin = nextUpdates.minStockLevel !== undefined ? nextUpdates.minStockLevel : existing.minStockLevel;
      nextUpdates.stockStatus = computeStockStatus(nextQty, nextMin);
    }

    const dbUpdates = toDbPayload(nextUpdates);
    if (Object.keys(dbUpdates).length === 0) {
      return this.findById(id);
    }

    const { data, error } = await getSupabase()
      .from('Product')
      .update(dbUpdates)
      .eq('id', id)
      .select(PRODUCT_WITH_CATEGORY)
      .maybeSingle();

    if (error) throw mapSupabaseError(error, 'Failed to update product.');
    return normalizeProduct(data);
  },

  async adjustInventoryQuantity(id, { quantity, expectedUpdatedAt, updatedBy } = {}) {
    const existing = await this.findById(id);
    if (!existing) return { product: null, conflict: false };

    if (expectedUpdatedAt && existing.updatedAt && String(existing.updatedAt) !== String(expectedUpdatedAt)) {
      return { product: existing, conflict: true };
    }

    const nextQty = Math.floor(Number(quantity));
    const nextStockStatus = computeStockStatus(nextQty, existing.minStockLevel);

    let query = getSupabase()
      .from('Product')
      .update({
        quantity: nextQty,
        stock_status: nextStockStatus,
        updated_by: updatedBy
      })
      .eq('id', id);

    if (expectedUpdatedAt) {
      query = query.eq('updated_at', expectedUpdatedAt);
    }

    const { data, error } = await query.select(PRODUCT_WITH_CATEGORY).maybeSingle();
    if (error) throw mapSupabaseError(error, 'Failed to update inventory quantity.');
    if (!data && expectedUpdatedAt) {
      return { product: await this.findById(id), conflict: true };
    }
    return { product: normalizeProduct(data), conflict: false };
  },

  async assignCategory(productIds, categoryId, updatedBy) {
    const { data, error } = await getSupabase()
      .from('Product')
      .update({ category_id: categoryId, updated_by: updatedBy })
      .in('id', productIds)
      .select('id');

    if (error) throw mapSupabaseError(error, 'Failed to assign products to category.');
    return (data || []).length;
  },

  async deleteById(id) {
    const { error } = await getSupabase()
      .from('Product')
      .delete()
      .eq('id', id);

    if (error) throw mapSupabaseError(error, 'Failed to delete product.');
  }
};

export default productRepository;
