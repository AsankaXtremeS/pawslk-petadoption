// Language in the URL for the translated public pages:
//   /animals (English)   /si/animals (Sinhala)   /ta/animals (Tamil)
// Only pages whose content is fully translated get /si and /ta versions
// (LOCALIZED_PAGES). Others (pet pages, about, articles, account pages) have
// one URL and follow the visitor's chosen language as before.

export type Lang = 'en' | 'si' | 'ta';
export const URL_LANGS = ['si', 'ta'] as const;
export type UrlLang = (typeof URL_LANGS)[number];

export const baseLang = (lng: string | undefined | null): Lang => {
  const base = (lng || 'en').split('-')[0];
  return base === 'si' || base === 'ta' ? base : 'en';
};

/** Translated public pages (path patterns without the language prefix). */
export const LOCALIZED_PAGES = ['/', '/animals', '/adopt/:slug', '/lost-pets', '/lost-pets/:slug', '/dashboard'] as const;

export function isLocalizedPath(path: string): boolean {
  return (
    path === '/' ||
    path === '/animals' ||
    path === '/lost-pets' ||
    path === '/dashboard' ||
    /^\/adopt\/[^/]+$/.test(path) ||
    /^\/lost-pets\/[^/]+$/.test(path)
  );
}

/** "/si/adopt/galle" -> { lang: 'si', path: '/adopt/galle' }; "/adopt/galle" -> { lang: undefined, path: '/adopt/galle' }. */
export function splitLangPath(pathname: string): { lang: UrlLang | undefined; path: string } {
  const m = /^\/(si|ta)(\/.*)?$/.exec(pathname);
  if (!m) return { lang: undefined, path: pathname || '/' };
  return { lang: m[1] as UrlLang, path: m[2] || '/' };
}

/**
 * The URL of `to` in `lang`: "/animals" + si -> "/si/animals". Untranslated
 * pages, external links and English are returned unchanged. Keeps ?query and #hash.
 */
export function localizePath(to: string, lang: string | undefined | null): string {
  if (!to.startsWith('/') || to.startsWith('//')) return to;
  const i = to.search(/[?#]/);
  const pathname = i === -1 ? to : to.slice(0, i);
  const rest = i === -1 ? '' : to.slice(i);
  const { path } = splitLangPath(pathname);
  // Untranslated pages keep their URL as given (e.g. an article's /si/articles/... link)
  if (!isLocalizedPath(path)) return to;
  const l = baseLang(lang);
  if (l === 'en') return path + rest;
  return `/${l}${path === '/' ? '' : path}${rest}`;
}

/**
 * The language a URL is in: its /si or /ta prefix (translated pages and
 * articles), English for an unprefixed translated page, undefined otherwise.
 */
export function pageLangFromUrl(pathname: string): Lang | undefined {
  const { lang, path } = splitLangPath(pathname);
  if (lang) return lang;
  return isLocalizedPath(path) ? 'en' : undefined;
}

/** All language URLs of a translated page (for hreflang), keyed by language. */
export function languageAlternates(path: string): Record<Lang, string> | undefined {
  if (!isLocalizedPath(path)) return undefined;
  return { en: path, si: localizePath(path, 'si'), ta: localizePath(path, 'ta') };
}
