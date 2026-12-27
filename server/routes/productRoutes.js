import express from 'express';
import {
  getPublicProducts,
  getPublicProductById,
  getPublicProductBySlug,
  getPublicProductLetterCounts,
  downloadPublicProductPdf
} from '../controllers/productController.js';
import { validateUuid } from '../middleware/securityMiddleware.js';

const router = express.Router();

router.get('/', getPublicProducts);
router.get('/letter-counts', getPublicProductLetterCounts);
router.get('/slug/:slug/pdf', downloadPublicProductPdf);
router.get('/slug/:slug', getPublicProductBySlug);
router.get('/:id', validateUuid('id'), getPublicProductById);

export default router;
