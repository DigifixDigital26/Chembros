import path from 'path';
import multer from 'multer';
import AppError from '../utils/AppError.js';

const IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

const DOC_MIME_TYPES = new Set(['application/pdf']);

const ATTACHMENT_MIME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'chemical/x-cdx',
  'chemical/x-cdxml',
  'text/xml',
  'application/xml',
  'chemical/x-mdl-molfile',
  'chemical/x-mdl-sdfile',
  'text/plain',
  'application/octet-stream'
]);
const ATTACHMENT_EXTENSIONS = new Set([
  '.pdf',
  '.doc',
  '.docx',
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.cdx',
  '.cdxml',
  '.mol',
  '.sdf'
]);
const EXECUTABLE_EXTENSIONS = new Set([
  '.exe', '.bat', '.cmd', '.sh', '.ps1', '.vbs', '.js', '.mjs', '.cjs',
  '.msi', '.dll', '.scr', '.php', '.py', '.rb', '.pl', '.jar', '.app', '.com'
]);

const storage = multer.memoryStorage();

const imageOnlyFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (IMAGE_MIME_TYPES.has(file.mimetype) && IMAGE_EXTENSIONS.has(ext)) {
    return cb(null, true);
  }
  return cb(new AppError('Only JPG, PNG, or WEBP images are allowed.', 400));
};

const PRODUCT_DOC_FIELDS = new Set([
  'technicalDataSheet',
  'safetyDataSheet',
  'coaDocument',
  'hplcReport',
  'nmrReport'
]);

const productAssetsFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (file.fieldname === 'images') {
    if (IMAGE_MIME_TYPES.has(file.mimetype) && IMAGE_EXTENSIONS.has(ext)) {
      return cb(null, true);
    }
    return cb(new AppError('Product images must be JPG, PNG, or WEBP.', 400));
  }

  if (PRODUCT_DOC_FIELDS.has(file.fieldname)) {
    if (DOC_MIME_TYPES.has(file.mimetype) && ext === '.pdf') {
      return cb(null, true);
    }
    return cb(new AppError('Scientific documents (CoA, HPLC, NMR, TDS, SDS) must be PDF files.', 400));
  }

  return cb(new AppError('Unexpected upload field.', 400));
};

const attachmentFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (EXECUTABLE_EXTENSIONS.has(ext)) {
    return cb(new AppError('Executable or script files are not permitted.', 400));
  }
  if (ATTACHMENT_EXTENSIONS.has(ext) && ATTACHMENT_MIME_TYPES.has(file.mimetype)) {
    return cb(null, true);
  }
  return cb(
    new AppError(
      'Attachment must be a PDF, DOC, DOCX, JPG, PNG, WEBP, ChemDraw (.cdx, .cdxml), MOL (.mol), or SDF (.sdf) file.',
      400
    )
  );
};

const matchesMagicBytes = (file) => {
  if (!file?.buffer || file.buffer.length < 4) return false;
  const buf = file.buffer;
  const ext = path.extname(file.originalname || '').toLowerCase();

  if (ext === '.jpg' || ext === '.jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (ext === '.png') {
    return buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  }
  if (ext === '.webp') {
    return (
      buf.length >= 12 &&
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  if (ext === '.pdf') {
    return buf.subarray(0, 5).equals(Buffer.from('%PDF-'));
  }
  if (ext === '.doc') {
    return buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]));
  }
  if (ext === '.docx') {
    return (
      buf.length >= 4 &&
      buf[0] === 0x50 &&
      buf[1] === 0x4b &&
      ((buf[2] === 0x03 && buf[3] === 0x04) || (buf[2] === 0x05 && buf[3] === 0x06))
    );
  }
  if (ext === '.cdx') {
    return buf.length >= 8 && buf.subarray(0, 8).toString('ascii') === 'VjCD0100';
  }
  if (ext === '.cdxml') {
    if (buf.includes(0x00)) return false;
    const text = buf.toString('utf8', 0, buf.length);
    return /<CDXML[\s>]/i.test(text) && !/<(?:script\b|!ENTITY\b)/i.test(text);
  }
  if (ext === '.mol') {
    if (buf.includes(0x00)) return false;
    const text = buf.toString('utf8');
    return (/V2000|V3000/.test(text) || /M\s+END/.test(text)) && !/^MZ|^#!|^\x7fELF/.test(text);
  }
  if (ext === '.sdf') {
    if (buf.includes(0x00)) return false;
    const text = buf.toString('utf8');
    return (text.includes('$$$$') || /M\s+END/.test(text)) && !/^MZ|^#!|^\x7fELF/.test(text);
  }
  return false;
};

export const verifyUploadedSignatures = (req, res, next) => {
  const files = [];
  if (req.file) files.push(req.file);
  if (req.files) {
    if (Array.isArray(req.files)) {
      files.push(...req.files);
    } else {
      for (const group of Object.values(req.files)) {
        if (Array.isArray(group)) files.push(...group);
      }
    }
  }

  for (const file of files) {
    if (!matchesMagicBytes(file)) {
      return next(new AppError('Uploaded file content does not match an allowed file format.', 400));
    }
  }
  return next();
};

export const uploadPublicationCover = multer({
  storage,
  fileFilter: imageOnlyFilter,
  limits: { files: 1, fileSize: 5 * 1024 * 1024, fields: 20, fieldSize: 400000 }
}).single('cover');

export const uploadSingleImage = multer({
  storage,
  fileFilter: imageOnlyFilter,
  limits: { files: 1, fields: 32, fieldSize: 24000, fileSize: 5 * 1024 * 1024 }
}).single('image');

export const uploadProductAssets = multer({
  storage,
  fileFilter: productAssetsFilter,
  limits: { files: 11, fields: 80, fieldSize: 200000, fileSize: 15 * 1024 * 1024 }
}).fields([
  { name: 'images', maxCount: 6 },
  { name: 'technicalDataSheet', maxCount: 1 },
  { name: 'safetyDataSheet', maxCount: 1 },
  { name: 'coaDocument', maxCount: 1 },
  { name: 'hplcReport', maxCount: 1 },
  { name: 'nmrReport', maxCount: 1 }
]);

export const uploadInquiryAttachment = multer({
  storage,
  fileFilter: attachmentFilter,
  limits: { files: 1, fields: 32, fieldSize: 24000, fileSize: 10 * 1024 * 1024 }
}).single('attachment');
