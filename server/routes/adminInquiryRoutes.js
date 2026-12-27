import express from 'express';
import { body } from 'express-validator';
import {
  getAdminInquiries,
  getAdminInquiryById,
  downloadInquiryAttachment,
  updateInquiryStatus,
  deleteInquiry,
  getInquiryAssignees,
  addInquiryNote,
  editInquiryNote,
  assignInquiry,
  addInquiryReply,
  archiveInquiry,
  restoreInquiry,
  exportInquiriesCsv
} from '../controllers/inquiryController.js';
import { protectAdmin } from '../middleware/authMiddleware.js';
import { validateUuid } from '../middleware/securityMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = express.Router();

router.use(protectAdmin);

router.get('/', getAdminInquiries);
router.get('/assignees', getInquiryAssignees);
router.get('/export', exportInquiriesCsv);
router.get('/:id', validateUuid('id'), getAdminInquiryById);
router.get('/:id/attachment', validateUuid('id'), downloadInquiryAttachment);
router.patch(
  '/:id/status',
  validateUuid('id'),
  [
    body('status')
      .isIn(['new', 'in_progress', 'replied', 'closed', 'in_review', 'quoted'])
      .withMessage('Invalid inquiry status.')
  ],
  validateRequest,
  updateInquiryStatus
);
router.patch('/:id/assign', validateUuid('id'), assignInquiry);
router.post(
  '/:id/notes',
  validateUuid('id'),
  [body('text').isString().trim().isLength({ min: 1, max: 2000 }).withMessage('Note text is required.')],
  validateRequest,
  addInquiryNote
);
router.put(
  '/:id/notes/:noteId',
  validateUuid('id'),
  [body('text').isString().trim().isLength({ min: 1, max: 2000 }).withMessage('Note text is required.')],
  validateRequest,
  editInquiryNote
);
router.post(
  '/:id/replies',
  validateUuid('id'),
  [
    body('subject').optional().isString().trim().isLength({ max: 250 }),
    body('message').isString().trim().isLength({ min: 1, max: 4000 }).withMessage('Reply message is required.')
  ],
  validateRequest,
  addInquiryReply
);
router.patch('/:id/archive', validateUuid('id'), archiveInquiry);
router.patch('/:id/restore', validateUuid('id'), restoreInquiry);
router.delete('/:id', validateUuid('id'), deleteInquiry);

export default router;
