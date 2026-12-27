import express from 'express';
import { body } from 'express-validator';
import {
  getAdminCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  assignProductsToCategory
} from '../controllers/categoryController.js';
import { protectAdmin } from '../middleware/authMiddleware.js';
import { uploadSingleImage, verifyUploadedSignatures } from '../middleware/uploadMiddleware.js';
import { validateUuid } from '../middleware/securityMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = express.Router();

router.use(protectAdmin);

router.get('/', getAdminCategories);
router.post('/', uploadSingleImage, verifyUploadedSignatures, createCategory);
router.put('/:id', validateUuid('id'), uploadSingleImage, verifyUploadedSignatures, updateCategory);
router.delete('/:id', validateUuid('id'), deleteCategory);
router.post(
  '/:id/assign-products',
  validateUuid('id'),
  [body('productIds').isArray({ min: 1 }).withMessage('Provide at least one product ID.')],
  validateRequest,
  assignProductsToCategory
);

export default router;
