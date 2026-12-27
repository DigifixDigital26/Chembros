import productRepository from '../repositories/productRepository.js';
import inquiryRepository from '../repositories/inquiryRepository.js';
import AppError from '../utils/AppError.js';
import { computeStockStatus, getDefaultLowStockThreshold } from '../utils/stock.js';
import { sanitizeSearchTerm } from '../utils/validators.js';

const calculateStockStatsFromDb = async () => {
  const defaultThreshold = getDefaultLowStockThreshold();
  const products = await productRepository.findAllForStockStats();

  let totalProducts = 0;
  let inStockProducts = 0;
  let lowStockProducts = 0;
  let outOfStockProducts = 0;
  let availableStockQuantity = 0;

  for (const prod of products) {
    totalProducts += 1;
    const qty = Math.max(0, Number(prod.quantity) || 0);
    availableStockQuantity += qty;
    const threshold =
      prod.minStockLevel !== undefined && prod.minStockLevel !== null
        ? Number(prod.minStockLevel)
        : defaultThreshold;
    const status = computeStockStatus(qty, threshold);
    if (status === 'in_stock') inStockProducts += 1;
    else if (status === 'low_stock') lowStockProducts += 1;
    else outOfStockProducts += 1;
  }

  return {
    totalProducts,
    inStockProducts,
    lowStockProducts,
    outOfStockProducts,
    availableStockQuantity,
    lowStockThreshold: defaultThreshold
  };
};

export const getAdminDashboardOverview = async (req, res, next) => {
  try {
    const [stockStats, totalInquiries, recentInquiries, recentProducts] = await Promise.all([
      calculateStockStatsFromDb(),
      inquiryRepository.countAll(),
      inquiryRepository.findRecent(5),
      productRepository.findRecent(5)
    ]);

    return res.json({
      success: true,
      stats: {
        ...stockStats,
        totalInquiries
      },
      recentInquiries,
      recentProducts
    });
  } catch (err) {
    return next(err);
  }
};

export const getInventoryList = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const stockStatus =
      req.query.stockStatus && ['in_stock', 'low_stock', 'out_of_stock'].includes(req.query.stockStatus)
        ? req.query.stockStatus
        : undefined;
    const search = req.query.search ? sanitizeSearchTerm(req.query.search) : undefined;

    const [{ items, total }, stockStats] = await Promise.all([
      productRepository.findInventory({ page, limit, stockStatus, search }),
      calculateStockStatsFromDb()
    ]);

    return res.json({
      success: true,
      items,
      summary: {
        total: stockStats.totalProducts,
        in_stock: stockStats.inStockProducts,
        low_stock: stockStats.lowStockProducts,
        out_of_stock: stockStats.outOfStockProducts,
        availableStockQuantity: stockStats.availableStockQuantity,
        lowStockThreshold: stockStats.lowStockThreshold
      },
      pagination: { total, page, limit, pages: Math.ceil(total / limit) }
    });
  } catch (err) {
    return next(err);
  }
};

export const updateInventoryQuantity = async (req, res, next) => {
  try {
    const product = await productRepository.findById(req.params.id);
    if (!product) {
      return next(new AppError('Product not found.', 404));
    }

    let nextQuantity;
    if (req.body.delta !== undefined) {
      const delta = Number(req.body.delta);
      if (!Number.isFinite(delta) || !Number.isInteger(delta)) {
        return next(new AppError('Quantity adjustment must be a valid integer (mg).', 400));
      }
      nextQuantity = Number(product.quantity ?? 0) + delta;
    } else if (req.body.quantity !== undefined) {
      const parsed = Number(req.body.quantity);
      if (!Number.isFinite(parsed) || !Number.isInteger(parsed)) {
        return next(new AppError('Quantity must be a valid whole number in mg.', 400));
      }
      nextQuantity = parsed;
    } else {
      return next(new AppError('Either quantity or delta (in mg) is required.', 400));
    }

    if (nextQuantity < 0) {
      return next(new AppError('Inventory quantity cannot be negative.', 400));
    }

    const { product: updated, conflict } = await productRepository.adjustInventoryQuantity(product.id, {
      quantity: nextQuantity,
      expectedUpdatedAt: req.body.expectedUpdatedAt,
      updatedBy: req.admin.id
    });

    if (conflict) {
      return next(
        new AppError(
          'Inventory was updated by another session. Refreshing latest quantity.',
          409
        )
      );
    }

    const stockStats = await calculateStockStatsFromDb();

    return res.json({
      success: true,
      message: `Inventory updated to ${updated.quantity} mg.`,
      item: updated,
      summary: {
        total: stockStats.totalProducts,
        in_stock: stockStats.inStockProducts,
        low_stock: stockStats.lowStockProducts,
        out_of_stock: stockStats.outOfStockProducts,
        availableStockQuantity: stockStats.availableStockQuantity,
        lowStockThreshold: stockStats.lowStockThreshold
      }
    });
  } catch (err) {
    return next(err);
  }
};
