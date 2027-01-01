import productRepository from '../repositories/productRepository.js';
import categoryRepository from '../repositories/categoryRepository.js';
import publicationRepository from '../repositories/publicationRepository.js';
import AppError from '../utils/AppError.js';

export const publicPaths = [
  '/', '/products', '/about', '/services', '/quality', '/research-development',
  '/request-quote', '/contact', '/privacy-policy', '/academic-program', '/terms',
  '/news', '/events', '/formulation-product-development', '/divisions/api-intermediates',
  '/divisions/custom-synthesis', '/divisions/impurity-synthesis', '/divisions/fluorescent-dyes',
  '/divisions/specialty-fine-chemicals'
];

const escapeXml = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');

export async function buildSitemap(origin) {
  const [products, categories, news, events] = await Promise.all([
    productRepository.findPublishedForSitemap(),
    categoryRepository.findAll({ activeOnly: true }),
    publicationRepository.list('news'),
    publicationRepository.list('events')
  ]);
  const paths = new Map(publicPaths.map((path) => [path, null]));
  const populated = new Set(products.map((product) => String(product.categoryId)));
  for (const category of categories) {
    if (category.slug && populated.has(String(category.id))) {
      paths.set('/products?category=' + encodeURIComponent(category.slug), null);
    }
  }
  for (const [prefix, items] of [['products', products], ['news', news], ['events', events]]) {
    for (const { slug, updatedAt } of items) {
      if (slug && !/^(?:\.|\.\.)$|[\/\\]/.test(slug)) {
        paths.set('/' + prefix + '/' + encodeURIComponent(slug), updatedAt);
      }
    }
  }
  const entries = [];
  for (const [path, date] of paths) {
    const lastmod = date && Number.isFinite(Date.parse(date))
      ? '<lastmod>' + new Date(date).toISOString() + '</lastmod>' : '';
    entries.push('  <url><loc>' + escapeXml(origin + path) + '</loc>' + lastmod + '</url>');
  }
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + entries.join('\n') + '\n</urlset>\n';
}

export function sitemapHandler(origin) {
  let pending;
  return async (_req, res, next) => {
    try {
      pending ??= buildSitemap(origin).finally(() => { pending = null; });
      const xml = await pending;
      res.type('application/xml').set('Cache-Control', 'public, max-age=300').send(xml);
    } catch {
      res.set('Cache-Control', 'no-store').set('Retry-After', '60');
      next(new AppError('Sitemap temporarily unavailable.', 503));
    }
  };
}
