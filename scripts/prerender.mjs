// Build step 3 of 3 (see "build" in package.json):
//   1. vite build                     -> dist/ (client app + one HTML file per route, with meta tags)
//   2. vite build --ssr ...           -> dist-ssr/entry-server.js
//   3. node scripts/prerender.mjs     -> puts the rendered page into each public route's HTML
//
// Each public page then ships its real headings, text and links in the HTML, so
// crawlers that don't run JavaScript can read it and visitors see the page
// before the JS has loaded. main.tsx hydrates it.
//
// It also writes dist/app-shell.html (the plain static shell, no page content),
// which api/animal-page.js uses as the template for /animals/:id, and
// dist/sitemap.xml (public routes; district pages only when they have listings).
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const dist = resolve('dist');
const SHELL = /<!--app-shell-->[\s\S]*?<!--\/app-shell-->/;

const { render, PAGE_META, SUPABASE, listingFiltersFor, prefetchScript, activeDistricts, buildSitemap, sitemapRoutes } = await import(
  pathToFileURL(resolve('dist-ssr/entry-server.js')).href
);

const fileFor = (route) => (route === '/' ? 'index.html' : `${route.slice(1)}.html`);

async function prerender(route, file) {
  const path = resolve(dist, file);
  const html = await readFile(path, 'utf8');
  if (!SHELL.test(html)) throw new Error(`prerender: app-shell markers not found in ${file}`);
  const body = await render(route);
  // Listing pages: start their default query (and first photo downloads) before the JS arrives
  const listing = listingFiltersFor(route);
  const prefetch = listing && SUPABASE.supabaseUrl && SUPABASE.apiKey ? prefetchScript({ ...SUPABASE, ...listing }) : '';
  const out = html
    .replace('<meta charset="UTF-8" />', () => `<meta charset="UTF-8" />
    ${prefetch}`)
    .replace(SHELL, () => body)
    // Tells main.tsx the root holds prerendered markup it can hydrate
    .replace('<div id="root">', '<div id="root" data-ssr>');
  await writeFile(path, out);
  return body.length;
}

// Keep the empty shell before index.html is overwritten.
const index = await readFile(resolve(dist, 'index.html'), 'utf8');
if (!SHELL.test(index)) throw new Error('prerender: app-shell markers not found in index.html');
await writeFile(resolve(dist, 'app-shell.html'), index);

const routes = Object.keys(PAGE_META);
let bytes = 0;
for (const route of routes) bytes += await prerender(route, fileFor(route));
bytes += await prerender('/404', '404.html');

console.log(`prerender: ${routes.length + 1} pages (${Math.round(bytes / 1024)} KB of markup), plus app-shell.html`);

// Sitemap. Never fails the build: without the database every district page is listed.
async function openListings() {
  const { supabaseUrl, apiKey } = SUPABASE;
  if (!supabaseUrl || !apiKey) throw new Error('Supabase env vars are not set');
  const res = await fetch(`${supabaseUrl}/rest/v1/animals?select=location_name,post_type&is_adopted=eq.false`, {
    headers: { apikey: apiKey },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Supabase responded ${res.status}`);
  return res.json();
}
let active = null;
try {
  active = activeDistricts(await openListings());
} catch (err) {
  console.warn(`prerender: listing all district pages in the sitemap (${err.message})`);
}
const sitemapList = sitemapRoutes(active);
await writeFile(resolve(dist, 'sitemap.xml'), buildSitemap(sitemapList, new Date().toISOString().slice(0, 10)));
console.log(`prerender: sitemap.xml with ${sitemapList.length} of ${routes.length} public routes`);
process.exit(0);
