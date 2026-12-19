// Vercel Function: serves articles written at /admin/articles (see rewrites in
// vercel.json): /articles/<slug>, /si/articles/<slug>, /ta/articles/<slug>. The
// built-in articles are static files, which Vercel serves first, so they never
// reach this. Old /guides/... URLs redirect here permanently (vercel.json).
//
// Like api/animal-page.js it returns the app shell with the article's meta tags
// (title, description, cover photo, canonical, hreflang, breadcrumbs), the
// article itself as static HTML for crawlers, and the row as JSON so the app
// renders it straight away (see useArticle). New or edited articles show up
// immediately, without a redeploy (short CDN cache).

import { fillShellMain, injectMeta } from '../src/lib/seo-core.js';
import { articleDataScript, articleLangs, articlePageBody, getArticleMeta } from '../src/lib/articleCore.js';

const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const LANGS = new Set(['en', 'si', 'ta']);

let shellCache = null;

async function getShell(origin, cookie) {
  if (shellCache) return shellCache;
  // dist/app-shell.html (scripts/prerender.mjs); forward the cookie for protected preview deployments
  const res = await fetch(`${origin}/app-shell`, { headers: cookie ? { cookie } : {} });
  if (!res.ok) throw new Error(`App shell responded ${res.status}`);
  shellCache = await res.text();
  return shellCache;
}

async function fetchArticle(slug) {
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const apiKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!supabaseUrl || !apiKey) throw new Error('Supabase env vars are not configured');
  // RLS only returns published articles to the public key
  const res = await fetch(`${supabaseUrl}/rest/v1/articles?slug=eq.${encodeURIComponent(slug)}&published=eq.true&select=*&limit=1`, {
    headers: { apikey: apiKey },
  });
  if (!res.ok) throw new Error(`Supabase responded ${res.status}`);
  const rows = await res.json();
  return rows[0] ?? null;
}

// Other published articles for the "Related articles" links (no bodies except the
// translations' presence, which articleLangs needs). Optional: [] on any error.
async function fetchRelated(slug) {
  try {
    const supabaseUrl = process.env.VITE_SUPABASE_URL;
    const apiKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    const cols = 'id,slug,title_en,description_en,title_si,description_si,body_si,title_ta,description_ta,body_ta,cover_url';
    const res = await fetch(
      `${supabaseUrl}/rest/v1/articles?published=eq.true&slug=neq.${encodeURIComponent(slug)}&select=${cols}&order=published_at.desc&limit=6`,
      { headers: { apikey: apiKey } },
    );
    return res.ok ? await res.json() : [];
  } catch {
    return [];
  }
}

const htmlResponse = (body, status, cacheControl) =>
  new Response(body, {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': cacheControl },
  });

export async function GET(request) {
  const url = new URL(request.url);
  const slug = (url.searchParams.get('slug') || '').toLowerCase();
  const lang = LANGS.has(url.searchParams.get('lang')) ? url.searchParams.get('lang') : 'en';

  let shell;
  try {
    shell = await getShell(url.origin, request.headers.get('cookie'));
  } catch (err) {
    console.error('article-page: could not load app shell:', err);
    return new Response('Service temporarily unavailable', {
      status: 503,
      headers: { 'Retry-After': '60', 'Cache-Control': 'no-store' },
    });
  }

  const notFound = (cache) => htmlResponse(injectMeta(shell, getArticleMeta(null, slug || 'not-found', lang)), 404, cache);
  if (!SLUG_RE.test(slug)) return notFound('public, s-maxage=3600');

  try {
    const [article, related] = await Promise.all([fetchArticle(slug), fetchRelated(slug)]);
    // Missing, unpublished, or not written in this language
    if (!article || !articleLangs(article).includes(lang)) return notFound('public, s-maxage=60');
    const html = fillShellMain(injectMeta(shell, getArticleMeta(article, slug, lang)), articlePageBody(article, lang, related)).replace(
      '</body>',
      `  ${articleDataScript(article)}\n  </body>`,
    );
    return htmlResponse(html, 200, 'public, s-maxage=300, stale-while-revalidate=3600');
  } catch (err) {
    // Database unreachable: serve the shell (the app loads the article itself), uncached
    console.error('article-page: serving shell without article data:', err);
    const meta = { title: 'Pet Care Article | PawConnect', description: 'Pet adoption and care articles for Sri Lanka on PawConnect.', path: url.pathname };
    return htmlResponse(injectMeta(shell, meta), 200, 'no-store');
  }
}

// Link checkers and some crawlers use HEAD: same status and headers as GET, no body.
export async function HEAD(request) {
  const res = await GET(request);
  return new Response(null, { status: res.status, headers: res.headers });
}
