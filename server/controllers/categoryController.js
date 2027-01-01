import categoryRepository from '../repositories/categoryRepository.js';
import productRepository from '../repositories/productRepository.js';
import { getDefaultLowStockThreshold } from '../utils/stock.js';
import AppError from '../utils/AppError.js';
import { createSlug } from '../utils/slugify.js';
import { isValidRecordId, normalizeRecordId } from '../utils/validators.js';
import { uploadBuffer, deleteStoredAsset } from '../services/storageService.js';

const parseTranslations = (raw) => {
  let parsed = {};
  if (typeof raw === 'string') {
    if (raw.length > 20000) {
      throw new AppError('Translations payload exceeds maximum allowed size.', 400);
    }
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new AppError('Invalid translations JSON payload.', 400);
    }
  } else if (raw && typeof raw === 'object') {
    parsed = raw;
  }

  const enName = String(parsed.en?.name || parsed.fr?.name || parsed.zh?.name || 'Untitled Category').trim().slice(0, 140);
  return {
    en: {
      name: String(parsed.en?.name || enName).trim().slice(0, 140),
      description: String(parsed.en?.description || '').trim().slice(0, 1000)
    },
    fr: {
      name: String(parsed.fr?.name || enName).trim().slice(0, 140),
      description: String(parsed.fr?.description || parsed.en?.description || '').trim().slice(0, 1000)
    },
    zh: {
      name: String(parsed.zh?.name || enName).trim().slice(0, 140),
      description: String(parsed.zh?.description || parsed.en?.description || '').trim().slice(0, 1000)
    }
  };
};

export const getPublicCategories = async (req, res, next) => {
  try {
    const [categories, countMap] = await Promise.all([
      categoryRepository.findAll({ activeOnly: true }),
      productRepository.countByCategory({ activeOnly: true })
    ]);

    const enriched = categories.map((cat) => ({
      ...cat,
      productCount: countMap.get(String(cat.id)) || 0
    }));

    return res.json({ success: true, categories: enriched });
  } catch (err) {
    return next(err);
  }
};

export const getAdminCategories = async (req, res, next) => {
  try {
    const [categories, countMap] = await Promise.all([
      categoryRepository.findAll({ activeOnly: false }),
      productRepository.countByCategory({ activeOnly: false })
    ]);

    const enriched = categories.map((cat) => ({
      ...cat,
      productCount: countMap.get(String(cat.id)) || 0
    }));

    return res.json({ success: true, categories: enriched, lowStockThreshold: getDefaultLowStockThreshold() });
  } catch (err) {
    return next(err);
  }
};

export const createCategory = async (req, res, next) => {
  try {
    const translations = parseTranslations(req.body.translations);
    const slug = createSlug(req.body.slug || translations.en.name);
    if (!slug) {
      return next(new AppError('Category slug is required.', 400));
    }

    let image = { url: '' };
    if (req.file) {
      const uploaded = await uploadBuffer(req.file, 'categories', 'image');
      image = { url: uploaded.url };
    }

    const category = await categoryRepository.create({
      slug,
      translations,
      image,
      displayOrder: Number(req.body.displayOrder) || 0,
      isActive: req.body.isActive === undefined ? true : req.body.isActive === true || req.body.isActive === 'true'
    });

    return res.status(201).json({
      success: true,
      message: 'Category created successfully.',
      category: { ...category, productCount: 0 }
    });
  } catch (err) {
    return next(err);
  }
};

export const updateCategory = async (req, res, next) => {
  try {
    const category = await categoryRepository.findById(req.params.id);
    if (!category) {
      return next(new AppError('Category not found.', 404));
    }

    const updates = {};
    if (req.body.translations) {
      updates.translations = parseTranslations(req.body.translations);
    }
    if (req.body.slug) {
      const nextSlug = createSlug(req.body.slug);
      if (!nextSlug) return next(new AppError('Category slug cannot be empty.', 400));
      updates.slug = nextSlug;
    }
    if (req.body.displayOrder !== undefined) {
      updates.displayOrder = Number(req.body.displayOrder) || 0;
    }
    if (req.body.isActive !== undefined) {
      updates.isActive = req.body.isActive === true || req.body.isActive === 'true';
    }

    if (req.file) {
      const uploaded = await uploadBuffer(req.file, 'categories', 'image');
      updates.image = { url: uploaded.url };
    } else if (req.body.removeImage === 'true' && category.image?.url) {
      updates.image = { url: '' };
    }

    const updated = Object.keys(updates).length > 0
      ? await categoryRepository.updateById(category.id, updates)
      : category;
    if (updated && updates.image && category.image?.url) await deleteStoredAsset({ url: category.image.url });
    const productCount = await productRepository.countForCategory(category.id);

    return res.json({
      success: true,
      message: 'Category updated successfully.',
      category: { ...updated, productCount }
    });
  } catch (err) {
    return next(err);
  }
};

export const deleteCategory = async (req, res, next) => {
  try {
    const category = await categoryRepository.findById(req.params.id);
    if (!category) {
      return next(new AppError('Category not found.', 404));
    }

    const assignedCount = await productRepository.countForCategory(category.id);
    if (assignedCount > 0) {
      return next(
        new AppError(
          `Cannot delete category while ${assignedCount} product(s) are assigned to it. Reassign products first.`,
          400
        )
      );
    }

    await categoryRepository.deleteById(category.id);
    if (category.image?.url) {
      await deleteStoredAsset({ url: category.image.url });
    }

    return res.json({
      success: true,
      message: 'Category deleted successfully.'
    });
  } catch (err) {
    return next(err);
  }
};

export const assignProductsToCategory = async (req, res, next) => {
  try {
    const category = await categoryRepository.findById(req.params.id);
    if (!category) {
      return next(new AppError('Category not found.', 404));
    }

    const { productIds } = req.body;
    if (!Array.isArray(productIds) || productIds.length === 0) {
      return next(new AppError('Provide at least one product ID to assign.', 400));
    }

    const validIds = productIds.filter((pid) => isValidRecordId(pid)).map((pid) => normalizeRecordId(pid));
    if (validIds.length !== productIds.length) {
      return next(new AppError('One or more product identifiers are invalid.', 400));
    }

    const modifiedCount = await productRepository.assignCategory(validIds, category.id, req.admin.id);

    return res.json({
      success: true,
      message: `${modifiedCount} product(s) assigned to ${category.translations.en.name}.`
    });
  } catch (err) {
    return next(err);
  }
};
