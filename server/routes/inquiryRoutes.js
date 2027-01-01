import express from 'express';
import { body } from 'express-validator';
import { submitInquiry } from '../controllers/inquiryController.js';
import { inquiryLimiter } from '../middleware/rateLimitMiddleware.js';
import { uploadInquiryAttachment, verifyUploadedSignatures } from '../middleware/uploadMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import { isValidRecordId } from '../utils/validators.js';

const router = express.Router();

router.post(
  '/',
  inquiryLimiter,
  uploadInquiryAttachment,
  verifyUploadedSignatures,
  [
    body('fullName').isString().trim().isLength({ min: 1, max: 150 }).withMessage('Full name is required.'),
    body('email').isString().trim().isEmail().withMessage('Valid business email is required.'),
    body('type').optional().isIn(['contact', 'quote']).withMessage('Invalid inquiry type.'),
    body('serviceCategory').optional().isString().trim().isLength({ max: 160 }),
    body('companyName').optional().isString().trim().isLength({ max: 180 }),
    body('country').optional().isString().trim().isLength({ max: 120 }),
    body('phone').optional().isString().trim().isLength({ max: 40 }),
    body('subject').optional().isString().trim().isLength({ max: 250 }),
    body('product')
      .optional({ values: 'falsy' })
      .custom((val) => isValidRecordId(String(val)))
      .withMessage('Invalid product reference.'),
    body('productName').optional().isString().trim().isLength({ max: 250 }),
    body('casNumber').optional().isString().trim().isLength({ max: 80 }),
    body('requiredQuantity').optional().isString().trim().isLength({ max: 120 }),
    body('targetPurity').optional().isString().trim().isLength({ max: 120 }),
    body('projectRequirements').optional().isString().trim().isLength({ max: 4000 }),
    body('message').optional().isString().trim().isLength({ max: 4000 }),
    body('ndaRequested').optional().isBoolean().toBoolean(),
    body('privacyConsent').custom((value, { req }) => {
      const consent = value ?? req.body.consent;
      return consent === true || consent === 'true';
    }).withMessage('Please agree to the privacy policy before submitting.'),
    body('website').optional().isString().trim().isLength({ max: 200 }),
    body('language').optional().isIn(['en', 'fr', 'zh'])
  ],
  validateRequest,
  submitInquiry
);

export default router;
