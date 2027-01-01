import { Router } from 'express';
import { uploadPublicationCover as upload } from '../middleware/uploadMiddleware.js';
import { protectAdmin } from '../middleware/authMiddleware.js';
import { validateUuid } from '../middleware/securityMiddleware.js';
import AppError from '../utils/AppError.js';
import repository from '../repositories/publicationRepository.js';
import { sanitizeBody, decodeCover, validatePublication, orderEvents } from '../services/publicationService.js';
import { uploadBuffer, deleteStoredAsset, resolvePrivateAttachmentPath } from '../services/storageService.js';

const handler = (fn) => (req, res, next) => fn(req, res).catch(next);
const serialize = ({ coverKey: _privateKey, ...item }) =>
  item.body ? { ...item, body: sanitizeBody(item.body) } : item;

export function publicationRoutes(admin = false) {
  const router = Router();
  if (admin) router.use(protectAdmin);
  const base = '/:kind(news|events)';
  const record = base + (admin ? '/:id' : '/:slug');
  if (admin) router.param('id', validateUuid());
  const load = (req) => repository.find(req.params.kind, admin ? req.params.id : req.params.slug, admin);

  router.get(
    base,
    handler(async (req, res) => {
      const items = await repository.list(req.params.kind, admin);
      if (!admin && req.params.kind === 'events') orderEvents(items);
      res.json({ items: items.map(serialize) });
    })
  );
  router.get(
    record,
    handler(async (req, res) => res.json({ item: serialize(await load(req)) }))
  );
  router.get(
    record + '/cover',
    handler(async (req, res) => {
      const item = await load(req);
      if (!item.coverKey?.startsWith('publications/')) throw new AppError('Image not found.', 404);
      const path = resolvePrivateAttachmentPath(item.coverKey);
      if (!path) throw new AppError('Image not found.', 404);
      res.sendFile(path, { cacheControl: false });
    })
  );
  if (!admin) return router;

  const save = handler(async (req, res) => {
    const previous = req.params.id ? await load(req) : null;
    const data = validatePublication(req.params.kind, req.body);
    if (!req.file && !previous) throw new AppError('Select a cover image.', 400);
    const cover = req.file ? await decodeCover(req.file) : null;
    if (req.params.preview) return res.json({ item: data });
    if (previous && req.body.updatedAt !== previous.updatedAt)
      throw new AppError('This record changed. Reload before saving.', 409);
    const asset = cover ? await uploadBuffer(cover, 'publications', 'image', { privateStorage: true }) : null;
    data.coverKey = asset?.storageKey || previous.coverKey;
    let item;
    try {
      item = await repository.save(data, previous);
    } catch (error) {
      if (asset) await deleteStoredAsset(asset);
      throw error;
    }
    if (asset && previous) await deleteStoredAsset({ storageKey: previous.coverKey });
    res.status(previous ? 200 : 201).json({ item: serialize(item) });
  });
  router.post(base, upload, save);
  router.put(record, upload, save);
  router.post([base + '/:preview(preview)', record + '/:preview(preview)'], upload, save);
  router.delete(
    record,
    handler(async (req, res) => {
      const item = await load(req);
      await repository.remove(item);
      await deleteStoredAsset({ storageKey: item.coverKey });
      res.sendStatus(204);
    })
  );
  return router;
}
