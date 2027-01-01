import sanitize from 'sanitize-html';
import sharp from 'sharp';
import AppError from '../utils/AppError.js';

function invalid(message) {
  throw new AppError(message, 400);
}
function instant(value, label) {
  if (
    !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(value) ||
    !Number.isFinite(Date.parse(value)) ||
    new Date(value).toISOString().slice(0, 19) !== value.slice(0, 19)
  )
    invalid(label + ' must be a valid UTC date and time.');
  return new Date(value).toISOString();
}
function link(value, label) {
  if (!value) return null;
  if (
    !/^https?:\/\/[^\s]+$/i.test(value) ||
    !URL.canParse(value) ||
    new URL(value).username ||
    new URL(value).password
  )
    invalid(label + ' must be an HTTP or HTTPS URL.');
  return value;
}

export function sanitizeBody(body) {
  return sanitize(body, {
    allowedTags: ['p', 'br', 'strong', 'em', 'b', 'i', 'h2', 'h3', 'ul', 'ol', 'li', 'blockquote', 'a'],
    allowedAttributes: { a: ['href', 'title'] },
    allowedSchemes: ['https', 'http', 'mailto'],
    allowProtocolRelative: false
  });
}

export function validatePublication(kind, input) {
  function field(name, label, max, required = true) {
    const value = typeof input[name] === 'string' ? input[name].trim() : '';
    if (required && !value) invalid(label + ' is required.');
    if (value.length > max) invalid(label + ' must be at most ' + max + ' characters.');
    return value;
  }
  const title = field('title', 'Title', 180);
  const slug = field('slug', 'Slug', 160);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug))
    invalid('Use lowercase letters, digits and single hyphens for the slug.');
  const summary = field('summary', 'Summary', 1000);
  const body = sanitizeBody(field('body', 'Body', 100000));
  if (
    !sanitize(body, { allowedTags: [] })
      .replace(/&nbsp;/g, ' ')
      .trim()
  )
    invalid('Body must contain text.');
  const coverAlt = field('coverAlt', 'Image description', 300);
  const { status } = input;
  if (!['draft', 'published'].includes(status)) invalid('Invalid publication status.');
  const publishAt = instant(input.publishAt, 'Publication date');
  const data = {
    kind,
    title,
    slug,
    summary,
    body,
    coverAlt,
    status,
    publishAt,
    updatedAt: new Date().toISOString()
  };
  if (kind === 'events') {
    const timeZone = field('timeZone', 'Time zone', 80);
    try {
      new Intl.DateTimeFormat('en', { timeZone });
    } catch {
      invalid('Choose a valid IANA time zone.');
    }
    const startsAt = instant(input.startsAt, 'Start');
    const endsAt = input.endsAt ? instant(input.endsAt, 'End') : null;
    if (endsAt && endsAt <= startsAt) invalid('End must be after start.');
    const venue = field('venue', 'Venue', 300, false);
    const onlineUrl = link(field('onlineUrl', 'Online link', 2048, false), 'Online link');
    const registrationUrl = link(field('registrationUrl', 'Registration URL', 2048, false), 'Registration URL');
    if (!venue && !onlineUrl) invalid('Provide a venue or an online link.');
    Object.assign(data, { timeZone, startsAt, endsAt, venue, onlineUrl, registrationUrl });
  }
  return data;
}

export async function decodeCover(file) {
  try {
    const image = sharp(file.buffer, { limitInputPixels: 24000000, failOn: 'warning' });
    const { format } = await image.metadata();
    if (
      !['jpeg', 'png', 'webp'].includes(format) ||
      file.mimetype !== 'image/' + format ||
      !/\.(jpe?g|png|webp)$/i.test(file.originalname)
    )
      throw new Error();
    const buffer = await image
      .rotate()
      .resize({ width: 2200, withoutEnlargement: true })
      .webp({ quality: 88 })
      .toBuffer();
    return { buffer, originalname: 'cover.webp', mimetype: 'image/webp', size: buffer.length };
  } catch {
    invalid('Use a valid JPEG, PNG or WebP cover up to 5 MB and 24 megapixels.');
  }
}

export function orderEvents(items, now = Date.now()) {
  const past = (item) => Date.parse(item.endsAt || item.startsAt) < now;
  return items.sort(
    (a, b) =>
      Number(past(a)) - Number(past(b)) || (past(a) ? -1 : 1) * (Date.parse(a.startsAt) - Date.parse(b.startsAt))
  );
}
