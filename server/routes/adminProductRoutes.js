import express from 'express';
import { body } from 'express-validator';
import {
  getAdminProducts,
  getAdminProductById,
  createProduct,
  updateProduct,
  updateProductStatus,
  deleteProduct
} from '../controllers/productController.js';
import { protectAdmin } from '../middleware/authMiddleware.js';
import { uploadProductAssets, verifyUploadedSignatures } from '../middleware/uploadMiddleware.js';
import { validateUuid } from '../middleware/securityMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = express.Router();

router.use(protectAdmin);

router.get('/', getAdminProducts);
router.get('/:id', validateUuid('id'), getAdminProductById);
router.post('/', uploadProductAssets, verifyUploadedSignatures, createProduct);
router.put('/:id', validateUuid('id'), uploadProductAssets, verifyUploadedSignatures, updateProduct);
router.patch(
  '/:id/status',
  validateUuid('id'),
  [
    body('status').optional().isIn(['active', 'draft', 'archived']).withMessage('Invalid status value.'),
    body('isFeatured').optional().isBoolean().withMessage('isFeatured must be boolean.')
  ],
  validateRequest,
  updateProductStatus
);
router.delete('/:id', validateUuid('id'), deleteProduct);

export default router;
