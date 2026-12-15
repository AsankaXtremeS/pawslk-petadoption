// Articles written at /admin/articles (table public.articles): URLs, meta tags,
// structured data and the static HTML that api/article-page.js serves. Shared
// by the app and Vercel functions, so plain JavaScript. Types: articleCore.d.ts.
//
// URLs: /guides/<slug> (English, always), /si/guides/<slug> and
// /ta/guides/<slug> when the article has that translation.
import { SITE_NAME, SITE_URL, absoluteUrl, detailPhotoUrl, socialImageUrl, truncate } from './seo-core.js';
import { articleHtml } from './articleMarkup.js';

export const ARTICLE_LANGS = ['en', 'si', 'ta'];

/** Id of the <script type="application/json"> carrying the article row to the app (see useArticle). */
export const ARTICLE_DATA_ID = 'article-data';

const escapeAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Languages the article is written in (English always first). */
export const articleLangs = (a) => ARTICLE_LANGS.filter((l) => l === 'en' || (a?.[`title_${l}`] && a?.[`body_${l}`]));

export const articlePath = (slug, lang = 'en') => (lang === 'en' ? `/guides/${slug}` : `/${lang}/guides/${slug}`);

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
      description: 'This article is not available. Browse pet adoption and care guides for Sri Lanka on PawConnect.',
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
      { name: 'Guides', path: '/guides' },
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

/** Static article HTML put inside the app shell's <main> (crawlers, and visitors until the JS loads). */
export function articlePageBody(a, lang = 'en') {
  const { title, description, body } = articleText(a, lang);
  const cover = articleCoverUrl(a.cover_url);
  const CARD = 'container mx-auto bg-white dark:bg-card rounded-3xl border border-black/[0.04] shadow-sm p-5 sm:p-8 md:p-12';
  // Same layout as the app (src/pages/WrittenArticle.tsx): with a cover photo, two columns from 1024px
  const card = `${CARD} ${cover ? 'max-w-6xl' : 'max-w-3xl'}`;
  return [
    // Same look as the app's article page: light grey page, white card
    `<div class="bg-gray-100 dark:bg-background min-h-[100dvh] pt-4 md:-mt-10 md:pt-14 pb-16 px-3 sm:px-4"><article class="${card}">`,
    cover ? '<div class="lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-10 xl:gap-14 lg:items-start">' : '<div>',
    cover ? `<div class="lg:sticky lg:top-24"><img src="${escapeAttr(cover)}" alt="" width="1200" height="630" fetchpriority="high" class="w-full h-auto rounded-2xl bg-muted mb-6 lg:mb-0"></div>` : '',
    '<div class="min-w-0">',
    `<h1 class="text-3xl md:text-4xl font-heading font-bold text-foreground leading-tight">${escapeHtml(title)}</h1>`,
    `<p class="mt-3 text-base md:text-lg text-muted-foreground leading-relaxed">${escapeHtml(description)}</p>`,
    `<div class="article-body mt-8">${articleHtml(body)}</div>`,
    '<p class="mt-10"><a href="/guides" class="font-bold text-teal-700 underline">More pet guides</a></p>',
    '</div></div>',
    jsonLdScript(articleJsonLd(a, lang)),
    '</article></div>',
  ].join('');
}

/** The article row for the app, as JSON that can't close its <script>. */
export function articleDataScript(a) {
  return `<script type="application/json" id="${ARTICLE_DATA_ID}">${JSON.stringify(a).replace(/</g, '\\u003c')}</script>`;
}

/** Card thumbnail for the /guides list. */
export const articleThumbUrl = (url) =>
  url && url.includes('/upload/') ? detailPhotoUrl(url).replace('w_1000,c_fill', 'w_640,h_336,c_fill') : url || undefined;
