// Articles written at /admin/articles (table public.articles): URLs, meta tags,
// structured data and the static HTML that api/article-page.js serves. Shared
// by the app and Vercel functions, so plain JavaScript. Types: articleCore.d.ts.
//
// URLs: /articles/<slug> (English, always), /si/articles/<slug> and
// /ta/articles/<slug> when the article has that translation. The old /guides/...
// addresses redirect here permanently (vercel.json).
import { SITE_NAME, SITE_URL, absoluteUrl, detailPhotoUrl, socialImageUrl, truncate } from './seo-core.js';
import { articleHtml } from './articleMarkup.js';

export const ARTICLE_LANGS = ['en', 'si', 'ta'];

/** Id of the <script type="application/json"> carrying the article row to the app (see useArticle). */
export const ARTICLE_DATA_ID = 'article-data';

const escapeAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Languages the article is written in (English always first). */
export const articleLangs = (a) => ARTICLE_LANGS.filter((l) => l === 'en' || (a?.[`title_${l}`] && a?.[`body_${l}`]));

export const articlePath = (slug, lang = 'en') => (lang === 'en' ? `/articles/${slug}` : `/${lang}/articles/${slug}`);

/** Title, description and body of the article in `lang` (undefined fields if not translated). */
export const articleText = (a, lang = 'en') => ({
  title: a[`title_${lang}`],
  description: a[`description_${lang}`],
  body: a[`body_${lang}`],
});

/** Cover photo for the article header (Cloudinary, 1200 px wide). */
export const articleCoverUrl = (url) =>
  url && url.includes('/upload/') ? url.replace('/upload/', '/upload/w_1200,c_limit,f_auto,q_auto/') : url || undefined;

/** PageMeta (see seo-core.d.ts) for the article in `lang`; noindex "not found" meta for a missing one. */
export function getArticleMeta(a, slug, lang = 'en') {
  const path = articlePath(slug, lang);
  if (!a || !articleLangs(a).includes(lang)) {
    return {
      title: 'Article Not Found | PawConnect',
      description: 'This article is not available. Browse pet adoption and care articles for Sri Lanka on PawConnect.',
      path,
      noindex: true,
    };
  }
  const { title, description } = articleText(a, lang);
  const langs = articleLangs(a);
  return {
    title: `${title} | PawConnect`,
    description: truncate(description),
    path,
    image: socialImageUrl(a.cover_url),
    preloadImage: articleCoverUrl(a.cover_url),
    type: 'article',
    locale: lang,
    alternates: langs.length > 1 ? Object.fromEntries(langs.map((l) => [l, articlePath(a.slug, l)])) : undefined,
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Articles', path: '/articles' },
      { name: title, path },
    ],
  };
}

/** schema.org Article for the article in `lang`. */
export function articleJsonLd(a, lang = 'en') {
  const { title, description } = articleText(a, lang);
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: title,
    description,
    inLanguage: lang,
    datePublished: a.published_at || a.created_at,
    dateModified: a.updated_at,
    mainEntityOfPage: absoluteUrl(articlePath(a.slug, lang)),
    image: a.cover_url ? socialImageUrl(a.cover_url) : `${SITE_URL}/og-image.jpg`,
    author: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
    publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL, logo: { '@type': 'ImageObject', url: `${SITE_URL}/favicon.png` } },
  };
}

export const jsonLdScript = (data) =>
  `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

/** Estimated reading time in minutes (about 200 words a minute, at least 1). */
export const readingMinutes = (body) => Math.max(1, Math.round(String(body || '').split(/\s+/).filter(Boolean).length / 200));

/**
 * Up to `limit` other published articles for the "Related articles" section,
 * those written in `lang` first. Each one is shown in `lang` when it has that
 * translation, otherwise in English.
 */
export function relatedArticles(list, currentSlug, lang = 'en', limit = 3) {
  const others = (list || []).filter((a) => a && a.slug !== currentSlug);
  const inLang = others.filter((a) => articleLangs(a).includes(lang));
  const rest = others.filter((a) => !articleLangs(a).includes(lang));
  return [...inLang, ...rest].slice(0, limit).map((a) => {
    const shown = articleLangs(a).includes(lang) ? lang : 'en';
    const { title, description } = articleText(a, shown);
    return { key: a.id || a.slug, path: articlePath(a.slug, shown), lang: shown, title, description, thumb: articleThumbUrl(a.cover_url) };
  });
}

/**
 * Static article HTML put inside the app shell's <main> (crawlers, and visitors
 * until the JS loads). Same layout as the app (src/pages/WrittenArticle.tsx):
 * a header with the cover photo beside the title on laptops, the text in a
 * readable column, then related articles.
 */
export function articlePageBody(a, lang = 'en', related = []) {
  const { title, description, body } = articleText(a, lang);
  const cover = articleCoverUrl(a.cover_url);
  const width = cover ? 'max-w-6xl' : 'max-w-3xl';
  const card = `container ${width} mx-auto bg-white dark:bg-card rounded-3xl border border-black/[0.04] shadow-sm p-5 sm:p-8 md:p-12`;
  const links = relatedArticles(related, a.slug, lang);
  return [
    `<div class="bg-gray-100 dark:bg-background min-h-[100dvh] pt-4 md:-mt-10 md:pt-14 pb-16 px-3 sm:px-4"><article class="${card}" lang="${lang}">`,
    `<header class="${cover ? 'lg:grid lg:grid-cols-2 lg:gap-12 lg:items-center' : ''}"><div>`,
    `<h1 class="text-3xl md:text-4xl font-heading font-bold text-foreground leading-tight">${escapeHtml(title)}</h1>`,
    `<p class="mt-4 text-base md:text-lg text-muted-foreground leading-relaxed">${escapeHtml(description)}</p>`,
    '</div>',
    cover ? `<img src="${escapeAttr(cover)}" alt="" width="1200" height="630" fetchpriority="high" class="mt-6 lg:mt-0 lg:order-first w-full h-auto rounded-2xl bg-muted">` : '',
    '</header>',
    `<div class="article-body max-w-[42rem] mx-auto mt-8 md:mt-12 pt-8 md:pt-10 border-t border-border/60">${articleHtml(body)}</div>`,
    jsonLdScript(articleJsonLd(a, lang)),
    '</article>',
    links.length
      ? `<section class="container ${width} mx-auto mt-12"><h2 class="text-2xl font-heading font-bold text-foreground mb-5">Related articles</h2><ul class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">${links
          .map((r) => `<li><a href="${escapeAttr(r.path)}" lang="${r.lang}" class="block h-full p-5 bg-white dark:bg-card border rounded-2xl"><span class="block font-heading font-bold text-foreground">${escapeHtml(r.title)}</span><span class="block mt-2 text-sm text-muted-foreground">${escapeHtml(r.description || '')}</span></a></li>`)
          .join('')}</ul></section>`
      : '',
    `<p class="container ${width} mx-auto mt-8"><a href="/articles" class="font-bold text-teal-700 underline">More articles</a></p>`,
    '</div>',
  ].join('');
}

/** The article row for the app, as JSON that can't close its <script>. */
export function articleDataScript(a) {
  return `<script type="application/json" id="${ARTICLE_DATA_ID}">${JSON.stringify(a).replace(/</g, '\\u003c')}</script>`;
}

/** Card thumbnail for the /articles list. */
export const articleThumbUrl = (url) =>
  url && url.includes('/upload/') ? detailPhotoUrl(url).replace('w_1000,c_fill', 'w_640,h_336,c_fill') : url || undefined;
