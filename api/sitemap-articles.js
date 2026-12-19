// Vercel Function: serves /sitemap-articles.xml (see rewrite in vercel.json).
// Lists the published articles written at /admin/articles, one entry per
// language with hreflang alternates. Built-in articles are in /sitemap.xml.

import { absoluteUrl } from '../src/lib/seo-core.js';
import { articleLangs, articlePath } from '../src/lib/articleCore.js';

const escapeXml = (s) =>
  s.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]);

function entries(article) {
  const langs = articleLangs(article);
  const lastmod = new Date(article.updated_at).toISOString().slice(0, 10);
  const links =
    langs.length > 1
      ? langs.map((l) => `\n    <xhtml:link rel="alternate" hreflang="${l}" href="${escapeXml(absoluteUrl(articlePath(article.slug, l)))}"/>`).join('') +
        `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(absoluteUrl(articlePath(article.slug)))}"/>`
      : '';
  return langs.map(
    (l) => `  <url>\n    <loc>${escapeXml(absoluteUrl(articlePath(article.slug, l)))}</loc>\n    <lastmod>${lastmod}</lastmod>${links}\n  </url>`,
  );
}

export async function GET() {
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const apiKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  try {
    if (!supabaseUrl || !apiKey) throw new Error('Supabase env vars are not configured');
    const res = await fetch(
      `${supabaseUrl}/rest/v1/articles?published=eq.true&select=slug,updated_at,title_si,body_si,title_ta,body_ta&order=published_at.desc`,
      { headers: { apikey: apiKey } },
    );
    if (!res.ok) throw new Error(`Supabase responded ${res.status}`);
    const articles = await res.json();
    const xml =
      '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n' +
      '        xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' +
      articles.flatMap(entries).join('\n') +
      '\n</urlset>\n';
    return new Response(xml, {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400',
      },
    });
  } catch (err) {
    console.error('sitemap-articles failed:', err);
    return new Response('Sitemap temporarily unavailable', {
      status: 503,
      headers: { 'Retry-After': '3600', 'Cache-Control': 'no-store' },
    });
  }
}

export async function HEAD(request) {
  const res = await GET(request);
  return new Response(null, { status: res.status, headers: res.headers });
}
