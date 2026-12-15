// Builds /sitemap.xml at build time (scripts/prerender.mjs) from PAGE_META, so it
// can't drift from the real routes. District pages are listed only when the
// district has open listings: empty ones are noindexed by the app (thin
// content), and listing them would send Google mixed signals.
import { DISTRICTS, PAGE_META } from './seo';
import { SITE_URL, absoluteUrl } from './seo-core.js';
import { districtOf } from '../utils/districtMatch';
import { GUIDES } from '../content/guides';

/** District names with at least one open adoption / lost-pet post. */
export interface ActiveDistricts {
  adopt: Set<string>;
  lost: Set<string>;
}

export function activeDistricts(rows: { location_name: string | null; post_type: string | null }[]): ActiveDistricts {
  const active: ActiveDistricts = { adopt: new Set(), lost: new Set() };
  for (const row of rows) {
    const district = districtOf(row.location_name);
    if (district) (row.post_type === 'lost' ? active.lost : active.adopt).add(district);
  }
  return active;
}

const districtBySlug = new Map(DISTRICTS.map((d) => [d.slug, d.name]));

/** Listing pages change whenever pets are posted: they get the build date as lastmod. */
const isListingPage = (route: string) => route === '/' || route === '/animals' || /^\/(adopt|lost-pets)(\/|$)/.test(route);
const guideDates = new Map(GUIDES.map((g) => [`/guides/${g.slug}`, g.updated]));

/**
 * Routes for the sitemap. `active` = districts with listings at build time;
 * null (the database couldn't be reached) keeps every district page.
 */
export function sitemapRoutes(active: ActiveDistricts | null): string[] {
  return Object.keys(PAGE_META).filter((route) => {
    const m = /^\/(adopt|lost-pets)\/([^/]+)$/.exec(route);
    const name = m && districtBySlug.get(m[2]);
    if (!name || !active) return true; // not a district page (or /adopt/dogs, /adopt/cats)
    return (m[1] === 'lost-pets' ? active.lost : active.adopt).has(name);
  });
}

export function buildSitemap(routes: string[], buildDate: string): string {
  const entries = routes.map((route) => {
    const date = isListingPage(route) ? buildDate : guideDates.get(route);
    const lastmod = date ? `\n    <lastmod>${date}</lastmod>` : '';
    const image = route === '/' ? `\n    <image:image>\n      <image:loc>${SITE_URL}/Hero.webp</image:loc>\n    </image:image>` : '';
    return `  <url>\n    <loc>${absoluteUrl(route)}</loc>${lastmod}${image}\n  </url>`;
  });
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<!-- Generated at build time by scripts/prerender.mjs (src/lib/sitemap.ts). Pet pages: /sitemap-animals.xml -->\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n' +
    '        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n' +
    entries.join('\n') +
    '\n</urlset>\n'
  );
}
