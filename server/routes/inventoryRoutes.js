import express from 'express';
import { body } from 'express-validator';
import {
  getInventoryList,
  getAdminDashboardOverview,
  updateInventoryQuantity
} from '../controllers/inventoryController.js';
import { protectAdmin } from '../middleware/authMiddleware.js';
import { validateUuid } from '../middleware/securityMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = express.Router();

router.use(protectAdmin);

router.get('/', getInventoryList);
router.get('/dashboard', getAdminDashboardOverview);
router.patch(
  '/:id',
  validateUuid('id'),
  [
    body('quantity').optional().isInt({ min: 0 }).withMessage('Quantity must be a non-negative integer (mg).'),
    body('delta').optional().isInt().withMessage('Delta must be an integer (mg).'),
    body('expectedUpdatedAt').optional().isString().trim()
  ],
  validateRequest,
  updateInventoryQuantity
);

export default router;
