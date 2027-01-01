import productRepository from '../repositories/productRepository.js';
import categoryRepository from '../repositories/categoryRepository.js';
import { getDefaultLowStockThreshold } from '../utils/stock.js';
import AppError from '../utils/AppError.js';
import { createSlug } from '../utils/slugify.js';
import {
  isValidRecordId,
  normalizeRecordId,
  sanitizeSearchTerm,
  validateCasNumber,
  validateMolecularFormula
} from '../utils/validators.js';
import { uploadBuffer, deleteStoredAsset } from '../services/storageService.js';
import { generateProductPdfBuffer } from '../services/productPdfService.js';

const parsePubchemCid = (val) => {
  if (val === undefined || val === null) return null;
  const trimmed = String(val).trim();
  if (!trimmed) return null;
  if (!/^\d{1,15}$/.test(trimmed)) {
    throw new AppError('PubChem CID must be a valid positive integer.', 400);
  }
  const num = Number(trimmed);
  if (!Number.isSafeInteger(num) || num <= 0) {
    throw new AppError('PubChem CID must be a valid positive integer.', 400);
  }
  return num;
};

const validateSmiles = (val) => {
  if (val === undefined || val === null) return '';
  const trimmed = String(val).trim();
  if (!trimmed) return '';
  if (trimmed.length > 2000) {
    throw new AppError('SMILES notation cannot exceed 2000 characters.', 400);
  }
  if (/[\x00-\x1F\x7F]/.test(trimmed)) {
    throw new AppError('SMILES notation contains invalid control characters.', 400);
  }
  return trimmed;
};

const sanitizeWhatWeOffer = (val) => {
  if (val === undefined || val === null) return '';
  return String(val)
    .replace(/\0/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .trim()
    .slice(0, 4000);
};

const sanitizePublicProduct = (product) => {
  if (!product) return null;
  const filterDoc = (doc) => {
    if (!doc || !doc.url) return {};
    if (doc.approved === false) return {};
    return doc;
  };
  const { createdBy, updatedBy, minStockLevel, quantity, relatedProductIds, price, ...visible } = product;
  return {
    ...visible,
    price: product.showPrice ? price : null,
    technicalDataSheet: filterDoc(product.technicalDataSheet),
    safetyDataSheet: filterDoc(product.safetyDataSheet),
    coaDocument: filterDoc(product.coaDocument),
    hplcReport: filterDoc(product.hplcReport),
    nmrReport: filterDoc(product.nmrReport)
  };
};

const parseApprovedFlag = (val, fallback = true) => {
  if (val === undefined || val === null || val === '') return fallback;
  if (val === false || val === 'false') return false;
  if (val === true || val === 'true') return true;
  return fallback;
};
const parseJsonField = (val, fallback) => {
  if (val === undefined || val === null || val === '') return fallback;
  if (typeof val === 'object') return val;
  if (typeof val !== 'string' || val.length > 50000) return fallback;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
};

const normalizeTranslations = (raw) => {
  const parsed = parseJsonField(raw, {});
  const en = parsed?.en && typeof parsed.en === 'object' ? parsed.en : {};
  const fr = parsed?.fr && typeof parsed.fr === 'object' ? parsed.fr : {};
  const zh = parsed?.zh && typeof parsed.zh === 'object' ? parsed.zh : {};

  const fallbackName = String(en.name || fr.name || zh.name || 'Untitled Compound').trim().slice(0, 220);
  const sanitizeSpecs = (list) =>
    Array.isArray(list)
      ? list
          .filter((s) => s && s.label && s.value)
          .slice(0, 30)
          .map((s) => ({
            label: String(s.label).trim().slice(0, 160),
            value: String(s.value).trim().slice(0, 500)
          }))
      : [];

  return {
    en: {
      name: String(en.name || fallbackName).trim().slice(0, 220),
      shortDescription: String(en.shortDescription || '').trim().slice(0, 500),
      description: String(en.description || '').trim().slice(0, 8000),
      specifications: sanitizeSpecs(en.specifications)
    },
    fr: {
      name: String(fr.name || en.name || fallbackName).trim().slice(0, 220),
      shortDescription: String(fr.shortDescription || en.shortDescription || '').trim().slice(0, 500),
      description: String(fr.description || en.description || '').trim().slice(0, 8000),
      specifications: sanitizeSpecs(fr.specifications?.length ? fr.specifications : en.specifications)
    },
    zh: {
      name: String(zh.name || en.name || fallbackName).trim().slice(0, 220),
      shortDescription: String(zh.shortDescription || en.shortDescription || '').trim().slice(0, 500),
      description: String(zh.description || en.description || '').trim().slice(0, 8000),
      specifications: sanitizeSpecs(zh.specifications?.length ? zh.specifications : en.specifications)
    }
  };
};

export const getPublicProducts = async (req, res, next) => {
  try {
    const query = req.sanitizedQuery || req.query;
    const page = Math.max(1, parseInt(query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || 12));

    let categoryId;
    if (query.category) {
      const categoryValue = String(query.category).trim().slice(0, 120);
      if (isValidRecordId(categoryValue)) {
        categoryId = normalizeRecordId(categoryValue);
      } else {
        const category = await categoryRepository.findBySlug(categoryValue, { activeOnly: true });
        if (!category) {
          return res.status(200).json({
            success: true,
            products: [],
            pagination: { total: 0, page, limit, pages: 0 }
          });
        }
        categoryId = category.id;
      }
    }

    const allowedStockStatuses = ['in_stock', 'low_stock', 'out_of_stock'];
    const stockStatus =
      query.stockStatus && allowedStockStatuses.includes(String(query.stockStatus))
        ? String(query.stockStatus)
        : undefined;

    const featured = String(query.featured) === 'true';

    let letter;
    if (query.letter) {
      const rawLetter = String(query.letter).trim();
      if (/^[a-zA-Z]$/.test(rawLetter)) {
        letter = rawLetter;
      }
    }

    const search = query.search ? sanitizeSearchTerm(query.search) : undefined;
    const sort = query.sort ? String(query.sort) : 'newest';
    const lang = ['en', 'fr', 'zh'].includes(String(query.lang)) ? String(query.lang) : 'en';

    const { products, total } = await productRepository.findPublic({
      page,
      limit,
      categoryId,
      stockStatus,
      featured,
      letter,
      search,
      sort,
      lang
    });

    return res.status(200).json({
      success: true,
      products: products.map(sanitizePublicProduct),
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    return next(err);
  }
};

export const getPublicProductLetterCounts = async (req, res, next) => {
  try {
    const query = req.sanitizedQuery || req.query;

    let categoryId;
    if (query.category) {
      const categoryValue = String(query.category).trim().slice(0, 120);
      if (isValidRecordId(categoryValue)) {
        categoryId = normalizeRecordId(categoryValue);
      } else {
        const category = await categoryRepository.findBySlug(categoryValue, { activeOnly: true });
        if (!category) {
          const emptyCounts = {};
          for (let code = 65; code <= 90; code += 1) {
            emptyCounts[String.fromCharCode(code)] = 0;
          }
          return res.status(200).json({ success: true, counts: emptyCounts, total: 0 });
        }
        categoryId = category.id;
      }
    }

    const allowedStockStatuses = ['in_stock', 'low_stock', 'out_of_stock'];
    const stockStatus =
      query.stockStatus && allowedStockStatuses.includes(String(query.stockStatus))
        ? String(query.stockStatus)
        : undefined;
    const featured = String(query.featured) === 'true';
    const search = query.search ? sanitizeSearchTerm(query.search) : undefined;
    const lang = ['en', 'fr', 'zh'].includes(String(query.lang)) ? String(query.lang) : 'en';

    const result = await productRepository.getLetterCounts({
      categoryId,
      stockStatus,
      featured,
      search,
      lang
    });

    return res.status(200).json({
      success: true,
      counts: result.counts,
      total: result.total
    });
  } catch (err) {
    return next(err);
  }
};

export const getPublicProductById = async (req, res, next) => {
  try {
    const product = await productRepository.findById(req.params.id, { activeOnly: true });
    if (!product) {
      return next(new AppError('Product not found.', 404));
    }
    return res.json({ success: true, product: sanitizePublicProduct(product) });
  } catch (err) {
    return next(err);
  }
};

export const getPublicProductBySlug = async (req, res, next) => {
  try {
    const slugParam = String(req.params.slug || '').trim().toLowerCase().slice(0, 180);
    const product = await productRepository.findBySlug(slugParam, { activeOnly: true });

    if (!product) {
      return next(new AppError('Product not found.', 404));
    }

    const categoryId = product.category?.id || product.category?._id || product.category;
    const relatedProducts = await productRepository.findRelatedActive(
      product.id,
      categoryId,
      4,
      product.relatedProductIds
    );

    return res.json({
      success: true,
      product: sanitizePublicProduct(product),
      relatedProducts: relatedProducts.map(sanitizePublicProduct)
    });
  } catch (err) {
    return next(err);
  }
};

export const downloadPublicProductPdf = async (req, res, next) => {
  try {
    const slugParam = String(req.params.slug || '').trim().toLowerCase().slice(0, 180);
    const product = await productRepository.findBySlug(slugParam, { activeOnly: true });

    if (!product) {
      return next(new AppError('Product not found.', 404));
    }

    const lang = ['en', 'fr', 'zh'].includes(String(req.query.lang)) ? String(req.query.lang) : 'en';
    const pdfBuffer = await generateProductPdfBuffer(sanitizePublicProduct(product), { lang });

    const safeFilename = `${(product.slug || product.sku || 'product').replace(/[^a-zA-Z0-9._-]/g, '_')}-datasheet.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    return res.send(pdfBuffer);
  } catch (err) {
    return next(err);
  }
};

export const getAdminProducts = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 15));

    const status =
      req.query.status && ['active', 'draft', 'archived'].includes(req.query.status)
        ? req.query.status
        : undefined;
    const stockStatus =
      req.query.stockStatus && ['in_stock', 'low_stock', 'out_of_stock'].includes(req.query.stockStatus)
        ? req.query.stockStatus
        : undefined;
    const categoryId =
      req.query.category && isValidRecordId(String(req.query.category))
        ? normalizeRecordId(String(req.query.category))
        : undefined;
    const search = req.query.search ? sanitizeSearchTerm(req.query.search) : undefined;

    const { products, total } = await productRepository.findAdmin({
      page,
      limit,
      status,
      stockStatus,
      categoryId,
      search
    });

    return res.json({
      success: true,
      products,
      pagination: { total, page, limit, pages: Math.ceil(total / limit) }
    });
  } catch (err) {
    return next(err);
  }
};

export const getAdminProductById = async (req, res, next) => {
  try {
    const product = await productRepository.findById(req.params.id);
    if (!product) {
      return next(new AppError('Product not found.', 404));
    }
    return res.json({ success: true, product });
  } catch (err) {
    return next(err);
  }
};

export const createProduct = async (req, res, next) => {
  try {
    const translations = normalizeTranslations(req.body.translations);
    const sku = String(req.body.sku || '').toUpperCase().trim().slice(0, 80);
    const slug = createSlug(req.body.slug || translations.en.name || sku).slice(0, 180);

    if (!sku) return next(new AppError('Product SKU is required.', 400));
    if (!translations.en.name || translations.en.name === 'Untitled Compound' && !req.body.translations) {
      return next(new AppError('Product name is required.', 400));
    }
    if (!slug) return next(new AppError('Product slug could not be generated.', 400));
    if (!req.body.category || !isValidRecordId(String(req.body.category))) {
      return next(new AppError('Valid category is required.', 400));
    }

    const casCheck = validateCasNumber(req.body.casNumber);
    if (!casCheck.valid) {
      return next(new AppError(casCheck.message, 400));
    }
    const formulaCheck = validateMolecularFormula(req.body.molecularFormula);
    if (!formulaCheck.valid) {
      return next(new AppError(formulaCheck.message, 400));
    }

    const parsedCategoryId = normalizeRecordId(String(req.body.category));
    const categoryExists = await categoryRepository.findById(parsedCategoryId);
    if (!categoryExists) return next(new AppError('Selected category does not exist.', 400));

    const quantity = Number(req.body.quantity ?? 0);
    if (!Number.isFinite(quantity) || quantity < 0) {
      return next(new AppError('Quantity cannot be negative.', 400));
    }

    const defaultThreshold = getDefaultLowStockThreshold();
    const minStockLevel =
      req.body.minStockLevel === undefined || req.body.minStockLevel === ''
        ? defaultThreshold
        : Number(req.body.minStockLevel);
    if (!Number.isFinite(minStockLevel) || minStockLevel < 0) {
      return next(new AppError('Minimum stock level cannot be negative.', 400));
    }

    let price = null;
    if (req.body.price !== undefined && req.body.price !== '' && req.body.price !== null) {
      const parsedPrice = Number(req.body.price);
      if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
        return next(new AppError('Price cannot be negative.', 400));
      }
      price = parsedPrice;
    }

    const rawPackSizes = parseJsonField(req.body.packSizes, ['10 mg', '25 mg', '50 mg', '100 mg']);
    const packSizes = Array.isArray(rawPackSizes)
      ? rawPackSizes.map((s) => String(s).trim().slice(0, 40)).filter(Boolean).slice(0, 20)
      : ['10 mg', '25 mg', '50 mg', '100 mg'];

    const pubchemCid = parsePubchemCid(req.body.pubchemCid);
    const smiles = validateSmiles(req.body.smiles);
    const whatWeOffer = sanitizeWhatWeOffer(req.body.whatWeOffer);
    const availabilityStatus = ['in_stock', 'made_to_order'].includes(req.body.availabilityStatus)
      ? req.body.availabilityStatus
      : 'made_to_order';
    const leadTime = String(req.body.leadTime || '').trim().slice(0, 120);
    const rawRelatedIds = parseJsonField(req.body.relatedProductIds, []);
    const relatedProductIds = Array.isArray(rawRelatedIds)
      ? rawRelatedIds.map((id) => String(id).trim()).filter((id) => isValidRecordId(id)).slice(0, 10)
      : [];

    const images = [];
    if (req.files?.images?.length) {
      for (const file of req.files.images) {
        const uploaded = await uploadBuffer(file, 'products/images', 'image');
        images.push({
          url: uploaded.url,
          alt: translations.en.name
        });
      }
    }

    let technicalDataSheet = {};
    if (req.files?.technicalDataSheet?.[0]) {
      const tds = await uploadBuffer(req.files.technicalDataSheet[0], 'products/documents', 'raw');
      technicalDataSheet = { url: tds.url, filename: tds.filename, approved: parseApprovedFlag(req.body.tdsApproved, true) };
    }

    let safetyDataSheet = {};
    if (req.files?.safetyDataSheet?.[0]) {
      const sds = await uploadBuffer(req.files.safetyDataSheet[0], 'products/documents', 'raw');
      safetyDataSheet = { url: sds.url, filename: sds.filename, approved: parseApprovedFlag(req.body.sdsApproved, true) };
    }

    let coaDocument = {};
    if (req.files?.coaDocument?.[0]) {
      const coa = await uploadBuffer(req.files.coaDocument[0], 'products/documents', 'raw');
      coaDocument = { url: coa.url, filename: coa.filename, approved: parseApprovedFlag(req.body.coaApproved, true) };
    }

    let hplcReport = {};
    if (req.files?.hplcReport?.[0]) {
      const hplc = await uploadBuffer(req.files.hplcReport[0], 'products/documents', 'raw');
      hplcReport = { url: hplc.url, filename: hplc.filename, approved: parseApprovedFlag(req.body.hplcApproved, true) };
    }

    let nmrReport = {};
    if (req.files?.nmrReport?.[0]) {
      const nmr = await uploadBuffer(req.files.nmrReport[0], 'products/documents', 'raw');
      nmrReport = { url: nmr.url, filename: nmr.filename, approved: parseApprovedFlag(req.body.nmrApproved, true) };
    }

    const product = await productRepository.create({
      sku,
      slug,
      category: parsedCategoryId,
      translations,
      casNumber: casCheck.value.slice(0, 80),
      pubchemCid,
      smiles,
      molecularFormula: formulaCheck.value.slice(0, 120),
      molecularWeight: String(req.body.molecularWeight || '').trim().slice(0, 80),
      whatWeOffer,
      purity: String(req.body.purity || '').trim().slice(0, 120),
      appearance: String(req.body.appearance || '').trim().slice(0, 160),
      storageCondition: String(req.body.storageCondition || '').trim().slice(0, 200),
      leadTime,
      availabilityStatus,
      relatedProductIds,
      packSizes,
      images,
      price,
      currency: String(req.body.currency || 'USD').trim().slice(0, 12),
      showPrice: req.body.showPrice === true || req.body.showPrice === 'true',
      quantity,
      minStockLevel,
      technicalDataSheet,
      safetyDataSheet,
      coaDocument,
      hplcReport,
      nmrReport,
      status: ['active', 'draft', 'archived'].includes(req.body.status) ? req.body.status : 'draft',
      isFeatured: req.body.isFeatured === true || req.body.isFeatured === 'true',
      createdBy: req.admin.id,
      updatedBy: req.admin.id
    });

    return res.status(201).json({
      success: true,
      message: 'Product created successfully.',
      product
    });
  } catch (err) {
    return next(err);
  }
};

export const updateProduct = async (req, res, next) => {
  try {
    const product = await productRepository.findById(req.params.id);
    if (!product) {
      return next(new AppError('Product not found.', 404));
    }

    const updates = {};

    if (req.body.translations) {
      updates.translations = normalizeTranslations(req.body.translations);
    }
    if (req.body.sku) {
      updates.sku = String(req.body.sku).toUpperCase().trim().slice(0, 80);
    }
    if (req.body.slug) {
      const nextSlug = createSlug(req.body.slug).slice(0, 180);
      if (!nextSlug) return next(new AppError('Product slug cannot be empty.', 400));
      updates.slug = nextSlug;
    }
    if (req.body.category) {
      if (!isValidRecordId(String(req.body.category))) {
        return next(new AppError('Invalid category identifier.', 400));
      }
      const nextCategoryId = normalizeRecordId(String(req.body.category));
      const cat = await categoryRepository.findById(nextCategoryId);
      if (!cat) return next(new AppError('Selected category does not exist.', 400));
      updates.category = nextCategoryId;
    }

    if (req.body.pubchemCid !== undefined) {
      updates.pubchemCid = parsePubchemCid(req.body.pubchemCid);
    }
    if (req.body.smiles !== undefined) {
      updates.smiles = validateSmiles(req.body.smiles);
    }
    if (req.body.whatWeOffer !== undefined) {
      updates.whatWeOffer = sanitizeWhatWeOffer(req.body.whatWeOffer);
    }

    if (req.body.casNumber !== undefined) {
      const casCheck = validateCasNumber(req.body.casNumber);
      if (!casCheck.valid) return next(new AppError(casCheck.message, 400));
      updates.casNumber = casCheck.value.slice(0, 80);
    }
    if (req.body.molecularFormula !== undefined) {
      const formulaCheck = validateMolecularFormula(req.body.molecularFormula);
      if (!formulaCheck.valid) return next(new AppError(formulaCheck.message, 400));
      updates.molecularFormula = formulaCheck.value.slice(0, 120);
    }
    if (req.body.availabilityStatus !== undefined && ['in_stock', 'made_to_order'].includes(req.body.availabilityStatus)) {
      updates.availabilityStatus = req.body.availabilityStatus;
    }
    if (req.body.relatedProductIds !== undefined) {
      const parsedRelated = parseJsonField(req.body.relatedProductIds, product.relatedProductIds || []);
      if (Array.isArray(parsedRelated)) {
        updates.relatedProductIds = parsedRelated
          .map((rid) => String(rid).trim())
          .filter((rid) => isValidRecordId(rid) && rid !== String(product.id))
          .slice(0, 10);
      }
    }

    const scalarLimits = {
      molecularWeight: 80,
      purity: 120,
      appearance: 160,
      storageCondition: 200,
      leadTime: 120,
      currency: 12
    };
    for (const [field, maxLen] of Object.entries(scalarLimits)) {
      if (req.body[field] !== undefined) {
        updates[field] = String(req.body[field]).trim().slice(0, maxLen);
      }
    }

    if (req.body.packSizes !== undefined) {
      const parsedPacks = parseJsonField(req.body.packSizes, product.packSizes);
      if (Array.isArray(parsedPacks)) {
        updates.packSizes = parsedPacks.map((s) => String(s).trim().slice(0, 40)).filter(Boolean).slice(0, 20);
      }
    }
    if (req.body.price !== undefined) {
      if (req.body.price === '' || req.body.price === null) {
        updates.price = null;
      } else {
        const parsedPrice = Number(req.body.price);
        if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
          return next(new AppError('Price cannot be negative.', 400));
        }
        updates.price = parsedPrice;
      }
    }
    if (req.body.showPrice !== undefined) {
      updates.showPrice = req.body.showPrice === true || req.body.showPrice === 'true';
    }
    if (req.body.isFeatured !== undefined) {
      updates.isFeatured = req.body.isFeatured === true || req.body.isFeatured === 'true';
    }
    if (req.body.status && ['active', 'draft', 'archived'].includes(req.body.status)) {
      updates.status = req.body.status;
    }
    if (req.body.quantity !== undefined) {
      const qty = Number(req.body.quantity);
      if (!Number.isFinite(qty) || qty < 0) return next(new AppError('Quantity cannot be negative.', 400));
      updates.quantity = qty;
    }
    if (req.body.minStockLevel !== undefined && req.body.minStockLevel !== '') {
      const minQty = Number(req.body.minStockLevel);
      if (!Number.isFinite(minQty) || minQty < 0) {
        return next(new AppError('Minimum stock level cannot be negative.', 400));
      }
      updates.minStockLevel = minQty;
    }

    const obsolete = [];
    let nextImages = [...(product.images || [])];
    if (req.body.existingImages !== undefined) {
      const requestedKept = parseJsonField(req.body.existingImages, null);
      if (!Array.isArray(requestedKept)) throw new AppError('Invalid image selection.', 400);
      const requestedUrls = new Set(
        requestedKept.map((img) => String(img?.url || ''))
      );

      const verifiedKept = [];
      for (const oldImg of nextImages) {
        if (requestedUrls.has(oldImg.url)) {
          verifiedKept.push(oldImg);
        } else {
          obsolete.push(oldImg);
        }
      }
      nextImages = verifiedKept;
    }

    if (req.files?.images?.length) {
      const productName = updates.translations?.en?.name || product.translations?.en?.name || '';
      for (const file of req.files.images) {
        if (nextImages.length >= 6) break;
        const uploaded = await uploadBuffer(file, 'products/images', 'image');
        nextImages.push({
          url: uploaded.url,
          alt: productName
        });
      }
    }
    if (req.body.existingImages !== undefined || req.files?.images?.length) {
      updates.images = nextImages;
    }

    const docSpecs = [
      { field: 'technicalDataSheet', removeKey: 'removeTds', approvedKey: 'tdsApproved' },
      { field: 'safetyDataSheet', removeKey: 'removeSds', approvedKey: 'sdsApproved' },
      { field: 'coaDocument', removeKey: 'removeCoa', approvedKey: 'coaApproved' },
      { field: 'hplcReport', removeKey: 'removeHplc', approvedKey: 'hplcApproved' },
      { field: 'nmrReport', removeKey: 'removeNmr', approvedKey: 'nmrApproved' }
    ];

    for (const { field, removeKey, approvedKey } of docSpecs) {
      const currentDoc = product[field];
      if (req.body[removeKey] === 'true' && currentDoc?.url) {
        obsolete.push(currentDoc);
        updates[field] = {};
      } else if (req.files?.[field]?.[0]) {
        if (currentDoc?.url) {
          obsolete.push(currentDoc);
        }
        const uploadedDoc = await uploadBuffer(req.files[field][0], 'products/documents', 'raw');
        updates[field] = {
          url: uploadedDoc.url,
          filename: uploadedDoc.filename,
          approved: parseApprovedFlag(req.body[approvedKey], true)
        };
      } else if (req.body[approvedKey] !== undefined && currentDoc?.url) {
        updates[field] = {
          ...currentDoc,
          approved: parseApprovedFlag(req.body[approvedKey], currentDoc.approved !== false)
        };
      }
    }

    updates.updatedBy = req.admin.id;
    const populated = await productRepository.updateById(product.id, updates);
    if (populated) await Promise.all(obsolete.map(({ url }) => deleteStoredAsset({ url })));

    return res.json({
      success: true,
      message: 'Product updated successfully.',
      product: populated
    });
  } catch (err) {
    return next(err);
  }
};

export const updateProductStatus = async (req, res, next) => {
  try {
    const product = await productRepository.findById(req.params.id);
    if (!product) {
      return next(new AppError('Product not found.', 404));
    }

    const updates = { updatedBy: req.admin.id };
    if (req.body.status && ['active', 'draft', 'archived'].includes(req.body.status)) {
      updates.status = req.body.status;
    }
    if (req.body.isFeatured !== undefined) {
      updates.isFeatured = req.body.isFeatured === true || req.body.isFeatured === 'true';
    }

    const updated = await productRepository.updateById(product.id, updates);

    return res.json({
      success: true,
      message: 'Product status updated.',
      product: updated
    });
  } catch (err) {
    return next(err);
  }
};

export const deleteProduct = async (req, res, next) => {
  try {
    const product = await productRepository.findById(req.params.id);
    if (!product) {
      return next(new AppError('Product not found.', 404));
    }

    await productRepository.deleteById(product.id);
    for (const img of product.images || []) {
      await deleteStoredAsset({ url: img.url });
    }
    for (const docField of ['technicalDataSheet', 'safetyDataSheet', 'coaDocument', 'hplcReport', 'nmrReport']) {
      if (product[docField]?.url) {
        await deleteStoredAsset({ url: product[docField].url });
      }
    }

    return res.json({
      success: true,
      message: 'Product deleted successfully.'
    });
  } catch (err) {
    return next(err);
  }
};
