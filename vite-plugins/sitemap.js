/**
 * Vite plugin: writes `sitemap.xml` into the build output and adds a
 * `Sitemap:` line to the copied `robots.txt`.
 *
 * URLs listed:
 *   - every storefront page in pages/*.html, except private/utility pages
 *     (404, search results, account, checkout, order confirmation, wishlist)
 *     and the bare detail templates (only their ?slug= URLs are listed);
 *     admin pages live in pages/admin/ and are never included
 *   - one detail URL per product in product-data/*.json
 *     (laptop → laptop-detail.html?slug=…, accessory → accessory-detail.html?slug=…;
 *     services have no detail page, so they are skipped)
 *
 * Absolute URLs come from `shop.siteUrl` in content/shop-settings.json
 * (Admin → Settings → Website address). If it is empty the sitemap is skipped
 * with a warning, because a sitemap with relative URLs is invalid.
 */
import fs from 'node:fs';
import path from 'node:path';

export const EXCLUDED_PAGES = new Set([
  '404',
  'search-results',
  'account',
  'checkout',
  'order-confirmation',
  'wishlist',
  // Bare detail templates show a default product; the per-slug URLs below are
  // the canonical ones, so listing the bare page would be duplicate content.
  'laptop-detail',
  'accessory-detail',
]);

const DETAIL_PAGE_BY_CATEGORY = {
  laptop: 'laptop-detail.html',
  accessory: 'accessory-detail.html',
};

export function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** Site-relative paths (leading slash) for the pages and products given. */
export function collectSitemapPaths({ pageNames = [], products = [] }) {
  const paths = [];
  const sortedPages = [...pageNames].sort((a, b) =>
    a === 'index' ? -1 : b === 'index' ? 1 : a.localeCompare(b)
  );
  for (const name of sortedPages) {
    if (EXCLUDED_PAGES.has(name) || name.includes('/') || name.startsWith('admin')) continue;
    paths.push(name === 'index' ? '/' : `/${name}.html`);
  }
  const sortedProducts = [...products]
    .filter((p) => p && p.slug && DETAIL_PAGE_BY_CATEGORY[p.category])
    .sort((a, b) => String(a.slug).localeCompare(String(b.slug)));
  for (const product of sortedProducts) {
    paths.push(
      `/${DETAIL_PAGE_BY_CATEGORY[product.category]}?slug=${encodeURIComponent(product.slug)}`
    );
  }
  return paths;
}

/** Full sitemap XML, or null when there is no site URL to make URLs absolute. */
export function buildSitemapXml({ siteUrl, pageNames = [], products = [] }) {
  const base = String(siteUrl || '').trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(base)) return null;
  const urls = collectSitemapPaths({ pageNames, products })
    .map((p) => `  <url><loc>${escapeXml(base + p)}</loc></url>`)
    .join('\n');
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls +
    '\n</urlset>\n'
  );
}

/** robots.txt text with exactly one `Sitemap:` line pointing at siteUrl. */
export function addSitemapToRobots(robotsTxt, siteUrl) {
  const base = String(siteUrl || '').trim().replace(/\/+$/, '');
  const withoutOld = String(robotsTxt || '')
    .split(/\r?\n/)
    .filter((line) => !/^\s*sitemap\s*:/i.test(line))
    .join('\n')
    .replace(/\n+$/, '');
  return `${withoutOld}\n\nSitemap: ${base}/sitemap.xml\n`;
}

function readProducts(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => {
      try {
        return JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

export function sitemapPlugin(projectRoot) {
  return {
    name: 'sitemap',
    apply: 'build',
    writeBundle(outputOptions) {
      const outDir = outputOptions.dir || path.resolve(projectRoot, 'exports');
      const settings = JSON.parse(
        fs.readFileSync(path.resolve(projectRoot, 'content/shop-settings.json'), 'utf8')
      );
      const siteUrl = settings?.shop?.siteUrl || '';
      const pageNames = fs
        .readdirSync(path.resolve(projectRoot, 'pages'))
        .filter((f) => f.endsWith('.html'))
        .map((f) => f.replace(/\.html$/, ''));
      const products = readProducts(path.resolve(projectRoot, 'product-data'));

      const xml = buildSitemapXml({ siteUrl, pageNames, products });
      if (!xml) {
        this.warn(
          'sitemap.xml skipped: set shop.siteUrl in content/shop-settings.json ' +
            '(Admin → Settings → Website address) to generate it.'
        );
        return;
      }
      fs.writeFileSync(path.join(outDir, 'sitemap.xml'), xml, 'utf8');

      const robotsPath = path.join(outDir, 'robots.txt');
      const robots = fs.existsSync(robotsPath) ? fs.readFileSync(robotsPath, 'utf8') : 'User-agent: *\nAllow: /\n';
      fs.writeFileSync(robotsPath, addSitemapToRobots(robots, siteUrl), 'utf8');
    },
  };
}
