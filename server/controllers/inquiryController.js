import crypto from 'crypto';
import inquiryRepository from '../repositories/inquiryRepository.js';
import productRepository from '../repositories/productRepository.js';
import adminRepository from '../repositories/adminRepository.js';
import AppError from '../utils/AppError.js';
import { isValidRecordId, normalizeRecordId, sanitizeSearchTerm } from '../utils/validators.js';
import {
  uploadBuffer,
  deleteStoredAsset,
  resolvePrivateAttachmentPath,
  sanitizeDisplayFilename
} from '../services/storageService.js';

export const submitInquiry = async (req, res, next) => {
  let attachment = {};
  let created = false;
  try {
    if (req.body.website && String(req.body.website).trim().length > 0) {
      return next(new AppError('Invalid submission.', 400));
    }

    const type = req.body.type === 'quote' ? 'quote' : 'contact';
    let productDoc = null;

    if (req.body.product && isValidRecordId(String(req.body.product))) {
      productDoc = await productRepository.findById(normalizeRecordId(String(req.body.product)), { activeOnly: true });
    }

    if (req.file) {
      attachment = await uploadBuffer(req.file, 'inquiries/attachments', 'raw', { privateStorage: true });
    }

    const toBool = (val) => val === true || val === 'true';

    let inquiry = await inquiryRepository.create({
      type,
      status: 'new',
      serviceCategory: String(req.body.serviceCategory || '').trim().slice(0, 160),
      fullName: String(req.body.fullName || '').trim().slice(0, 150),
      companyName: String(req.body.companyName || '').trim().slice(0, 180),
      email: String(req.body.email || '').trim().toLowerCase().slice(0, 180),
      country: String(req.body.country || '').trim().slice(0, 120),
      phone: String(req.body.phone || '').trim().slice(0, 40),
      subject: String(req.body.subject || '').trim().slice(0, 250),
      product: productDoc ? productDoc.id : null,
      productName: String(req.body.productName || productDoc?.translations?.en?.name || '').trim().slice(0, 250),
      casNumber: String(req.body.casNumber || '').trim().slice(0, 80),
      requiredQuantity: String(req.body.requiredQuantity || '').trim().slice(0, 120),
      targetPurity: String(req.body.targetPurity || '').trim().slice(0, 120),
      projectRequirements: String(req.body.projectRequirements || '').trim().slice(0, 4000),
      message: String(req.body.message || '').trim().slice(0, 4000),
      ndaRequested: toBool(req.body.ndaRequested),
      privacyConsent: toBool(req.body.privacyConsent) || toBool(req.body.consent),
      attachment,
      language: ['en', 'fr', 'zh'].includes(req.body.language) ? req.body.language : 'en'
    });

    created = true;
    if (inquiry.attachment?.storageKey) {
      const updatedAttachment = {
        ...inquiry.attachment,
        url: `/api/admin/inquiries/${inquiry.id}/attachment`
      };
      inquiry = await inquiryRepository.updateById(inquiry.id, { attachment: updatedAttachment }) || inquiry;
    }

    return res.status(201).json({
      success: true,
      message: 'Your inquiry has been submitted successfully.',
      inquiry: {
        id: inquiry.id,
        _id: inquiry.id,
        inquiryNumber: inquiry.inquiryNumber,
        type: inquiry.type
      }
    });
  } catch (err) {
    if (!created && attachment.storageKey) await deleteStoredAsset(attachment);
    return next(err);
  }
};

const ALLOWED_INQUIRY_STATUSES = ['new', 'in_progress', 'replied', 'closed', 'in_review', 'quoted'];

export const getAdminInquiries = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const type = req.query.type && ['contact', 'quote'].includes(req.query.type) ? req.query.type : undefined;
    const status =
      req.query.status && ALLOWED_INQUIRY_STATUSES.includes(req.query.status)
        ? req.query.status
        : undefined;
    const archived = ['true', 'false', 'all'].includes(req.query.archived) ? req.query.archived : 'false';
    const search = req.query.search ? sanitizeSearchTerm(req.query.search) : undefined;

    const { inquiries, total } = await inquiryRepository.findAdmin({ page, limit, type, status, search, archived });

    return res.json({
      success: true,
      inquiries,
      pagination: { total, page, limit, pages: Math.ceil(total / limit) }
    });
  } catch (err) {
    return next(err);
  }
};

export const getAdminInquiryById = async (req, res, next) => {
  try {
    const inquiry = await inquiryRepository.findById(req.params.id);
    if (!inquiry) {
      return next(new AppError('Inquiry not found.', 404));
    }
    return res.json({ success: true, inquiry });
  } catch (err) {
    return next(err);
  }
};

export const downloadInquiryAttachment = async (req, res, next) => {
  try {
    const inquiry = await inquiryRepository.findById(req.params.id, { includeStorageKey: true });
    if (!inquiry || !inquiry.attachment?.storageKey) {
      return next(new AppError('Attachment not found.', 404));
    }

    const safeFilename = sanitizeDisplayFilename(inquiry.attachment.filename || 'attachment');
    const filePath = resolvePrivateAttachmentPath(inquiry.attachment.storageKey);
    if (!filePath) {
      return next(new AppError('Attachment file not found.', 404));
    }

    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.download(filePath, safeFilename, { cacheControl: false });
  } catch (err) {
    return next(err);
  }
};

export const updateInquiryStatus = async (req, res, next) => {
  try {
    const nextStatus = String(req.body.status || '').trim();
    if (!ALLOWED_INQUIRY_STATUSES.includes(nextStatus)) {
      return next(new AppError('Invalid inquiry status.', 400));
    }

    const inquiry = await inquiryRepository.updateById(req.params.id, { status: nextStatus });
    if (!inquiry) {
      return next(new AppError('Inquiry not found.', 404));
    }

    return res.json({
      success: true,
      message: 'Inquiry status updated.',
      inquiry
    });
  } catch (err) {
    return next(err);
  }
};

export const deleteInquiry = async (req, res, next) => {
  try {
    const inquiry = await inquiryRepository.findById(req.params.id, { includeStorageKey: true });
    if (!inquiry) {
      return next(new AppError('Inquiry not found.', 404));
    }

    await inquiryRepository.deleteById(inquiry.id);
    if (inquiry.attachment?.storageKey || inquiry.attachment?.url) {
      await deleteStoredAsset({
        url: inquiry.attachment.url,
        storageKey: inquiry.attachment.storageKey
      });
    }

    return res.json({
      success: true,
      message: 'Inquiry deleted successfully.'
    });
  } catch (err) {
    return next(err);
  }
};

export const getInquiryAssignees = async (req, res, next) => {
  try {
    const admins = await adminRepository.listActiveAdmins();
    return res.json({ success: true, admins });
  } catch (err) {
    return next(err);
  }
};

export const addInquiryNote = async (req, res, next) => {
  try {
    const inquiry = await inquiryRepository.findById(req.params.id);
    if (!inquiry) return next(new AppError('Inquiry not found.', 404));

    const text = String(req.body.text || '').trim().slice(0, 2000);
    if (!text) return next(new AppError('Note text is required.', 400));

    const now = new Date().toISOString();
    const note = {
      id: crypto.randomUUID(),
      text,
      authorId: req.admin.id,
      authorName: req.admin.name || req.admin.email,
      createdAt: now,
      updatedAt: now
    };

    const nextNotes = [note, ...(inquiry.internalNotes || [])];
    const updated = await inquiryRepository.updateById(inquiry.id, { internalNotes: nextNotes });

    return res.status(201).json({
      success: true,
      message: 'Internal note added.',
      inquiry: updated
    });
  } catch (err) {
    return next(err);
  }
};

export const editInquiryNote = async (req, res, next) => {
  try {
    const inquiry = await inquiryRepository.findById(req.params.id);
    if (!inquiry) return next(new AppError('Inquiry not found.', 404));

    const text = String(req.body.text || '').trim().slice(0, 2000);
    if (!text) return next(new AppError('Note text is required.', 400));

    const notes = Array.isArray(inquiry.internalNotes) ? inquiry.internalNotes : [];
    const idx = notes.findIndex((n) => String(n.id) === String(req.params.noteId));
    if (idx === -1) return next(new AppError('Note not found.', 404));

    const nextNotes = notes.map((n, i) =>
      i === idx
        ? {
            ...n,
            text,
            updatedAt: new Date().toISOString(),
            editedByName: req.admin.name || req.admin.email
          }
        : n
    );

    const updated = await inquiryRepository.updateById(inquiry.id, { internalNotes: nextNotes });
    return res.json({
      success: true,
      message: 'Internal note updated.',
      inquiry: updated
    });
  } catch (err) {
    return next(err);
  }
};

export const assignInquiry = async (req, res, next) => {
  try {
    const inquiry = await inquiryRepository.findById(req.params.id);
    if (!inquiry) return next(new AppError('Inquiry not found.', 404));

    const rawAssignee = req.body.assignedTo;
    let assignedTo = null;
    if (rawAssignee !== null && rawAssignee !== undefined && rawAssignee !== '') {
      if (!isValidRecordId(String(rawAssignee))) {
        return next(new AppError('Invalid admin identifier.', 400));
      }
      const targetAdmin = await adminRepository.findById(normalizeRecordId(rawAssignee));
      if (!targetAdmin || !targetAdmin.isActive) {
        return next(new AppError('Selected admin account was not found or is inactive.', 404));
      }
      assignedTo = targetAdmin.id;
    }

    const updated = await inquiryRepository.updateById(inquiry.id, { assignedTo });
    return res.json({
      success: true,
      message: assignedTo ? 'Inquiry assigned.' : 'Inquiry unassigned.',
      inquiry: updated
    });
  } catch (err) {
    return next(err);
  }
};

export const addInquiryReply = async (req, res, next) => {
  try {
    const inquiry = await inquiryRepository.findById(req.params.id);
    if (!inquiry) return next(new AppError('Inquiry not found.', 404));

    const subject = String(req.body.subject || '').trim().slice(0, 250);
    const message = String(req.body.message || '').trim().slice(0, 4000);
    if (!message) return next(new AppError('Reply message is required.', 400));

    const replyEntry = {
      id: crypto.randomUUID(),
      subject: subject || `Re: ${inquiry.inquiryNumber}`,
      message,
      sentBy: req.admin.id,
      sentByName: req.admin.name || req.admin.email,
      createdAt: new Date().toISOString()
    };

    const nextReplies = [replyEntry, ...(inquiry.adminReplies || [])];
    const nextStatus = ['new', 'in_progress', 'in_review'].includes(inquiry.status) ? 'replied' : inquiry.status;
    const updated = await inquiryRepository.updateById(inquiry.id, {
      adminReplies: nextReplies,
      status: nextStatus
    });

    return res.status(201).json({
      success: true,
      message: 'Reply recorded.',
      inquiry: updated
    });
  } catch (err) {
    return next(err);
  }
};

export const archiveInquiry = async (req, res, next) => {
  try {
    const inquiry = await inquiryRepository.findById(req.params.id);
    if (!inquiry) return next(new AppError('Inquiry not found.', 404));

    const updated = await inquiryRepository.updateById(inquiry.id, {
      isArchived: true,
      archivedAt: new Date().toISOString()
    });
    return res.json({
      success: true,
      message: 'Inquiry archived.',
      inquiry: updated
    });
  } catch (err) {
    return next(err);
  }
};

export const restoreInquiry = async (req, res, next) => {
  try {
    const inquiry = await inquiryRepository.findById(req.params.id);
    if (!inquiry) return next(new AppError('Inquiry not found.', 404));

    const updated = await inquiryRepository.updateById(inquiry.id, {
      isArchived: false,
      archivedAt: null
    });
    return res.json({
      success: true,
      message: 'Inquiry restored.',
      inquiry: updated
    });
  } catch (err) {
    return next(err);
  }
};

const csvEscapeCell = (val) => {
  let str = String(val ?? '').replace(/\r?\n/g, ' ').trim();
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
};

export const exportInquiriesCsv = async (req, res, next) => {
  try {
    const type = req.query.type && ['contact', 'quote'].includes(req.query.type) ? req.query.type : undefined;
    const status =
      req.query.status && ALLOWED_INQUIRY_STATUSES.includes(req.query.status)
        ? req.query.status
        : undefined;
    const archived = ['true', 'false', 'all'].includes(req.query.archived) ? req.query.archived : 'false';
    const search = req.query.search ? sanitizeSearchTerm(req.query.search) : undefined;

    const rows = await inquiryRepository.findAllForExport({ type, status, search, archived });

    const headers = [
      'Reference',
      'Type',
      'Status',
      'Name',
      'Company',
      'Email',
      'Country',
      'Compound / Product',
      'CAS Number',
      'Required Quantity',
      'NDA Requested',
      'Archived',
      'Created At'
    ];

    const lines = [headers.map(csvEscapeCell).join(',')];
    for (const inq of rows) {
      lines.push(
        [
          inq.inquiryNumber,
          inq.type,
          inq.status,
          inq.fullName,
          inq.companyName,
          inq.email,
          inq.country,
          inq.productName || inq.subject,
          inq.casNumber,
          inq.requiredQuantity,
          inq.ndaRequested ? 'Yes' : 'No',
          inq.isArchived ? 'Yes' : 'No',
          inq.createdAt
        ]
          .map(csvEscapeCell)
          .join(',')
      );
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="chembros-enquiries-export.csv"');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.send(`\uFEFF${lines.join('\n')}`);
  } catch (err) {
    return next(err);
  }
};
