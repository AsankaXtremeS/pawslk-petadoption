// Shared SEO helpers. Plain JavaScript with no imports so the same code runs in
// the browser app (via src/lib/seo.ts), the Vite build (prerendered route HTML
// in vite.config.ts) and Vercel functions (api/animal-page.js).
// Types live in seo-core.d.ts.

export const SITE_URL = 'https://pawconnect.lk';
export const SITE_NAME = 'PawConnect';
export const DEFAULT_IMAGE = `${SITE_URL}/og-image.jpg`;
export const INDEX_ROBOTS = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
export const NOINDEX_ROBOTS = 'noindex, follow';

export const absoluteUrl = (path) => (path === '/' ? `${SITE_URL}/` : `${SITE_URL}${path}`);

/** Trim text to a search-snippet-friendly length without cutting mid-word. */
export function truncate(text, max = 155) {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  return clean.slice(0, clean.lastIndexOf(' ', max - 1)).replace(/[,.;:\s]+$/, '') + '…';
}

/** First photo URL from animals.photo_url (a JSON array, or a plain URL on legacy rows). */
export function firstPhoto(photoUrl) {
  if (!photoUrl) return undefined;
  try {
    const parsed = JSON.parse(photoUrl);
    if (Array.isArray(parsed)) return parsed.find((u) => typeof u === 'string' && u.length > 0);
  } catch {
    // Legacy rows store a single plain URL
  }
  return photoUrl;
}

// 1200×630 JPEG: the size and format WhatsApp, Facebook and X previews expect.
const SOCIAL_TRANSFORM = 'c_fill,g_auto,w_1200,h_630,f_jpg,q_auto';

/** Cloudinary photo cropped for link previews. Non-Cloudinary URLs are returned unchanged. */
export function socialImageUrl(url) {
  if (!url) return undefined;
  const marker = '/image/upload/';
  const i = url.indexOf(marker);
  if (!url.includes('res.cloudinary.com') || i === -1) return url;
  const at = i + marker.length;
  return `${url.slice(0, at)}${SOCIAL_TRANSFORM}/${url.slice(at)}`;
}

/**
 * Main photo URL on the pet detail page. Must stay identical to
 * getThumbnailUrl(url, 1000) in src/utils/cloudinary.ts (checked by seo.test.ts),
 * so the <link rel="preload"> in api/animal-page.js is reused by the <img>.
 */
export function detailPhotoUrl(url) {
  if (!url || !url.includes('cloudinary.com') || !url.includes('/upload/')) return url || undefined;
  return url.replace('/upload/', '/upload/w_1000,c_fill,g_auto,f_auto,q_auto/');
}

/** True when an image is known to be 1200×630, so og:image:width/height stay accurate. */
export const isSocialSized = (url) => !url || url === DEFAULT_IMAGE || url.includes(SOCIAL_TRANSFORM);

export function breadcrumbJsonLd(crumbs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: absoluteUrl(c.path),
    })),
  };
}

export const HOME_CRUMB = { name: 'Home', path: '/' };
export const ADOPT_CRUMB = { name: 'Pets for Adoption', path: '/animals' };

/** Category page an animal belongs to, used for breadcrumbs and "back to" links. */
export function animalCategory(animal) {
  if (animal.post_type === 'lost') return { name: 'Lost Pets', path: '/lost-pets' };
  return animal.type === 'cat'
    ? { name: 'Cats for Adoption', path: '/adopt/cats' }
    : { name: 'Dogs for Adoption', path: '/adopt/dogs' };
}

/** Adopted / reunited pets drop out of search results this long after closing, so results favour pets still looking. */
export const CLOSED_NOINDEX_DAYS = 90;

/** True for an adopted (or reunited) pet whose post closed more than CLOSED_NOINDEX_DAYS ago. */
export function isLongClosed(animal, now = Date.now()) {
  if (!animal?.is_adopted || !animal.adopted_at) return false;
  const closedAt = new Date(animal.adopted_at).getTime();
  return Number.isFinite(closedAt) && now - closedAt > CLOSED_NOINDEX_DAYS * 24 * 60 * 60 * 1000;
}

/**
 * SEO meta for /animals/:id. Always English to match <html lang="en"> in the
 * static HTML. Pass null/undefined for a missing animal (noindex). Pets closed
 * long ago stay viewable but are noindexed (see isLongClosed).
 */
export function getAnimalMeta(animal, id) {
  const path = `/animals/${id}`;
  if (!animal) {
    return {
      title: 'Animal Not Found | PawConnect',
      description: 'This listing is no longer available. Browse dogs and cats for adoption and lost pet alerts across Sri Lanka on PawConnect.',
      path,
      noindex: true,
    };
  }
  const species = animal.type === 'cat' ? 'Cat' : 'Dog';
  const lost = animal.post_type === 'lost';
  const place = animal.location_name;
  const heading = lost
    ? `${animal.is_adopted ? 'Reunited' : 'Lost'} ${species} in ${place}`
    : animal.is_adopted
      ? `${species} Adopted in ${place}`
      : `${species} for Adoption in ${place}`;
  const fallback = lost
    ? `Help find this lost ${species.toLowerCase()} last seen in ${place}, Sri Lanka. Share this alert or contact the owner on PawConnect.`
    : `Meet this ${species.toLowerCase()} looking for a loving home in ${place}, Sri Lanka. Adopt for free on PawConnect.`;
  const original = firstPhoto(animal.photo_url);
  return {
    title: `${heading} | PawConnect`,
    description: truncate(animal.description?.trim() || fallback),
    path,
    image: socialImageUrl(original),
    preloadImage: detailPhotoUrl(original),
    type: 'article',
    noindex: isLongClosed(animal),
    breadcrumbs: [HOME_CRUMB, animalCategory(animal), { name: heading, path }],
  };
}

const escapeAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Id of the <script type="application/json"> that carries the pet row to the app (see useAnimal). */
export const ANIMAL_DATA_ID = 'animal-data';

/** Pet row embedded in the page so the app renders the full detail page on its first render. */
export function animalDataScript(animal) {
  const json = JSON.stringify(animal).replace(/</g, '\\u003c');
  return `<script type="application/json" id="${ANIMAL_DATA_ID}">${json}</script>`;
}

/**
 * Static content for /animals/:id, shown inside the app shell until the app
 * renders (and read by crawlers that don't run JavaScript): photo, heading,
 * status, place, description and a link to the listing page.
 */
export function animalPageBody(animal, id) {
  const meta = getAnimalMeta(animal, id);
  const heading = meta.title.replace(/ \| PawConnect$/, '');
  const lost = animal.post_type === 'lost';
  const status = animal.is_adopted ? (lost ? 'Reunited' : 'Adopted') : lost ? 'Lost' : 'Available';
  const category = animalCategory(animal);
  const photo = meta.preloadImage;
  const description = animal.description?.trim();
  return [
    '<article class="container max-w-6xl px-4 pt-4 pb-10">',
    photo
      ? `<img src="${escapeAttr(photo)}" alt="${escapeAttr(heading)}" width="1000" height="1000" fetchpriority="high" class="w-full max-w-xl aspect-[6/5] sm:aspect-square object-cover rounded-[20px] md:rounded-3xl bg-muted">`
      : '',
    `<h1 class="mt-5 font-heading text-[22px] sm:text-3xl leading-tight font-extrabold text-[#13233f]">${escapeHtml(heading)}</h1>`,
    `<p class="mt-2 text-sm font-bold text-muted-foreground">${status} · ${escapeHtml(animal.location_name)}, Sri Lanka</p>`,
    description ? `<p class="mt-4 max-w-2xl whitespace-pre-line text-[15px] leading-relaxed text-slate-700">${escapeHtml(description)}</p>` : '',
    `<p class="mt-6"><a href="${category.path}" class="font-bold text-teal-700 underline">More ${escapeHtml(category.name.toLowerCase())}</a></p>`,
    '</article>',
  ].join('');
}

/** Puts `body` inside the app shell's empty <main> (see index.html). Unchanged if the shell has no <main>. */
export function fillShellMain(html, body) {
  return html.replace(/(<main\b[^>]*>)(<\/main>)/, (_, open, close) => open + body + close);
}

/** Id of the per-page JSON-LD <script>, shared with usePageMeta so client navigation replaces it. */
export const PAGE_JSONLD_ID = 'ld-page';

export function pageJsonLdScript(crumbs) {
  const json = JSON.stringify(breadcrumbJsonLd(crumbs)).replace(/</g, '\\u003c');
  return `<script type="application/ld+json" id="${PAGE_JSONLD_ID}">${json}</script>`;
}

// Head tags in index.html marked data-home-only (the hero image preload) are
// removed from every other page, where that image isn't shown.
const HOME_ONLY_TAG = /[ \t]*<link\b[^>]*\bdata-home-only\b[^>]*>\r?\n?/g;
const HOME_PATHS = new Set(['/', '/si', '/ta']);

/** og:locale per page language. */
export const OG_LOCALES = { en: 'en_US', si: 'si_LK', ta: 'ta_LK' };

/** <link rel="alternate" hreflang> tags for a page available in several languages (+ x-default = English). */
export function alternateLinks(alternates) {
  if (!alternates) return '';
  const tags = Object.entries(alternates).map(
    ([lang, path]) => `<link rel="alternate" hreflang="${lang}" href="${escapeAttr(absoluteUrl(path))}" />`,
  );
  if (alternates.en) tags.push(`<link rel="alternate" hreflang="x-default" href="${escapeAttr(absoluteUrl(alternates.en))}" />`);
  return tags.join('\n    ');
}

/**
 * Rewrites the SEO tags of the built index.html for one page. Throws if a tag
 * is missing so a changed index.html can't silently ship wrong metadata.
 */
export function injectMeta(html, meta) {
  const { title, description, path = '/', image, type = 'website', noindex = false, breadcrumbs, preloadImage, alternates, locale } = meta;
  const img = image || DEFAULT_IMAGE;
  const url = escapeAttr(absoluteUrl(path));
  const t = escapeAttr(title);
  const d = escapeAttr(description);
  const meta_ = (attr, key) => new RegExp(`(<meta\\s+${attr}="${key}"\\s+content=")[^"]*(")`);
  const tags = [
    [/(<title>)[^<]*(<\/title>)/, t],
    [meta_('name', 'description'), d],
    [meta_('name', 'robots'), noindex ? NOINDEX_ROBOTS : INDEX_ROBOTS],
    [/(<link\s+rel="canonical"\s+href=")[^"]*(")/, url],
    [meta_('property', 'og:title'), t],
    [meta_('property', 'og:description'), d],
    [meta_('property', 'og:url'), url],
    [meta_('property', 'og:type'), type],
    [meta_('property', 'og:image'), escapeAttr(img)],
    [meta_('property', 'og:image:alt'), t],
    [meta_('name', 'twitter:title'), t],
    [meta_('name', 'twitter:description'), d],
    [meta_('name', 'twitter:image'), escapeAttr(img)],
    [meta_('name', 'twitter:image:alt'), t],
  ];
  let out = tags.reduce((acc, [pattern, value]) => {
    if (!pattern.test(acc)) throw new Error(`injectMeta: tag not found in index.html: ${pattern}`);
    return acc.replace(pattern, (_, open, close) => open + value + close);
  }, html);
  if (!isSocialSized(img)) {
    out = out.replace(/[ \t]*<meta\s+property="og:image:(?:width|height)"\s+content="[^"]*"\s*\/?>\r?\n?/g, '');
  }
  if (!HOME_PATHS.has(path)) {
    out = out.replace(HOME_ONLY_TAG, '');
  }
  if (locale) {
    out = out
      .replace(/<html lang="[^"]*"/, `<html lang="${locale}"`)
      .replace(/(<meta\s+property="og:locale"\s+content=")[^"]*(")/, (_, open, close) => open + OG_LOCALES[locale] + close);
  }
  if (alternates) {
    out = out.replace('</head>', `  ${alternateLinks(alternates)}\n  </head>`);
  }
  if (preloadImage) {
    // The page's LCP photo: start downloading it before the JS that renders it has loaded
    out = out.replace('</head>', `  <link rel="preload" as="image" href="${escapeAttr(preloadImage)}" fetchpriority="high" />\n  </head>`);
  }
  if (breadcrumbs?.length) {
    out = out.replace('</head>', `  ${pageJsonLdScript(breadcrumbs)}\n  </head>`);
  }
  return out;
}
