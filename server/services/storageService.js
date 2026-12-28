import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const uploadsRoot = process.env.UPLOADS_DIR
  ? path.resolve(process.env.UPLOADS_DIR)
  : path.resolve(__dirname, '..', 'uploads');
export const privateUploadsRoot = process.env.PRIVATE_UPLOADS_DIR
  ? path.resolve(process.env.PRIVATE_UPLOADS_DIR)
  : path.resolve(__dirname, '..', 'private_uploads');

export const sanitizeDisplayFilename = (originalName = 'file') => {
  const base = path
    .basename(String(originalName || 'file'))
    .replace(/[\r\n\t"\\/:*?<>|]+/g, '_')
    .replace(/\s+/g, ' ')
    .trim();
  return (base || 'file').slice(0, 140);
};

const sanitizeDiskFilename = (originalName = 'file') => {
  const ext = path.extname(originalName).toLowerCase().replace(/[^a-z0-9.]/g, '');
  const base =
    path
      .basename(originalName, path.extname(originalName))
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 50) || 'asset';
  const suffix = crypto.randomBytes(6).toString('hex');
  return `${Date.now()}-${suffix}-${base}${ext}`;
};

const sanitizeFolder = (folder = 'general') => {
  const cleaned = String(folder || 'general')
    .replace(/\\/g, '/')
    .split('/')
    .map((seg) => seg.replace(/[^a-zA-Z0-9_-]/g, ''))
    .filter((seg) => seg && seg !== '.' && seg !== '..')
    .join('/');
  return cleaned || 'general';
};

export const uploadBuffer = async (file, folder = 'general', _resourceType = 'auto', options = {}) => {
  if (!file || !file.buffer) {
    throw new Error('No file buffer provided for upload');
  }

  const safeFolder = sanitizeFolder(folder);
  const displayFilename = sanitizeDisplayFilename(file.originalname);
  const privateStorage = Boolean(options.privateStorage);

  const rootDir = privateStorage ? privateUploadsRoot : uploadsRoot;
  const targetDir = path.resolve(rootDir, safeFolder);
  if (!targetDir.startsWith(rootDir)) {
    throw new Error('Invalid upload target directory');
  }

  fs.mkdirSync(targetDir, { recursive: true });
  const safeName = sanitizeDiskFilename(file.originalname);
  fs.writeFileSync(path.join(targetDir, safeName), file.buffer);

  const relativeKey = `${safeFolder}/${safeName}`;
  return {
    url: privateStorage ? '' : `/uploads/${relativeKey}`,
    storageKey: privateStorage ? relativeKey : '',
    filename: displayFilename,
    mimetype: file.mimetype,
    size: file.size
  };
};

export const resolvePrivateAttachmentPath = (storageKey = '') => {
  if (!storageKey) return null;
  const candidate = path.resolve(privateUploadsRoot, storageKey);
  if (!candidate.startsWith(privateUploadsRoot + path.sep)) {
    return null;
  }
  return fs.existsSync(candidate) ? candidate : null;
};

export const deleteStoredAsset = async ({ url, storageKey } = {}) => {
  if (storageKey) {
    const candidate = path.resolve(privateUploadsRoot, storageKey);
    if (candidate.startsWith(privateUploadsRoot + path.sep) && fs.existsSync(candidate)) {
      try {
        fs.unlinkSync(candidate);
      } catch (err) {
        console.warn('Private asset deletion warning:', err.message);
      }
    }
    return;
  }

  if (url && url.startsWith('/uploads/')) {
    const relative = url.replace(/^\/uploads\//, '');
    const candidate = path.resolve(uploadsRoot, relative);
    if (candidate.startsWith(uploadsRoot + path.sep) && fs.existsSync(candidate)) {
      try {
        fs.unlinkSync(candidate);
      } catch (err) {
        console.warn('Local asset deletion warning:', err.message);
      }
    }
  }
};
