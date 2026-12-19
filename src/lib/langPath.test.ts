import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isLocalizedPath, languageAlternates, localizePath, pageLangFromUrl, splitLangPath } from './langPath';
import { PAGE_META, pageMeta } from './seo';
import { buildSitemap } from './sitemap';
import { injectMeta } from './seo-core.js';

const indexHtml = readFileSync(resolve(__dirname, '../../index.html'), 'utf8');

describe('language URLs', () => {
  it('splits and adds the language prefix', () => {
    expect(splitLangPath('/si/adopt/galle')).toEqual({ lang: 'si', path: '/adopt/galle' });
    expect(splitLangPath('/ta')).toEqual({ lang: 'ta', path: '/' });
    expect(splitLangPath('/animals')).toEqual({ lang: undefined, path: '/animals' });
    expect(splitLangPath('/sitemap.xml').lang).toBeUndefined();

    expect(localizePath('/animals', 'si')).toBe('/si/animals');
    expect(localizePath('/', 'ta-LK')).toBe('/ta');
    expect(localizePath('/report?type=lost', 'si')).toBe('/report?type=lost'); // not translated
    expect(localizePath('/lost-pets/kandy?x=1#top', 'ta')).toBe('/ta/lost-pets/kandy?x=1#top');
    expect(localizePath('/si/animals', 'en')).toBe('/animals');
    expect(localizePath('/si/animals', 'ta')).toBe('/ta/animals');
    expect(localizePath('https://example.com/animals', 'si')).toBe('https://example.com/animals');
  });

  it('only translates pages whose content is translated', () => {
    for (const p of ['/', '/animals', '/adopt/dogs', '/adopt/galle', '/lost-pets', '/lost-pets/kandy', '/dashboard']) {
      expect(isLocalizedPath(p)).toBe(true);
    }
    for (const p of ['/about', '/contact', '/privacy', '/articles', '/articles/lost-pet-checklist', '/animals/abc', '/login', '/report']) {
      expect(isLocalizedPath(p)).toBe(false);
    }
    expect(pageLangFromUrl('/si/animals')).toBe('si');
    expect(pageLangFromUrl('/animals')).toBe('en');
    expect(pageLangFromUrl('/animals/abc')).toBeUndefined();
  });
});

describe('pageMeta', () => {
  it('gives translated pages their language URL, text and hreflang alternates', () => {
    const si = pageMeta('/adopt/galle', 'si');
    expect(si.path).toBe('/si/adopt/galle');
    expect(si.locale).toBe('si');
    expect(si.title).toContain('ගාල්ල');
    expect(si.alternates).toEqual({ en: '/adopt/galle', si: '/si/adopt/galle', ta: '/ta/adopt/galle' });
    expect(si.breadcrumbs?.map((c) => c.path)).toEqual(['/si', '/si/animals', '/si/adopt/galle']);
    expect(si.breadcrumbs?.[2].name).toBe('ගාල්ල දිස්ත්‍රික්කය');

    const en = pageMeta('/adopt/galle', 'en');
    expect(en.title).toBe(PAGE_META['/adopt/galle'].title);
    expect(en.path).toBe('/adopt/galle');
    expect(en.alternates?.ta).toBe('/ta/adopt/galle');
  });

  it('has Sinhala and Tamil text for every translated page', () => {
    for (const route of Object.keys(PAGE_META).filter(isLocalizedPath)) {
      for (const lang of ['si', 'ta']) {
        expect(pageMeta(route, lang).title, `${lang} ${route}`).not.toBe(PAGE_META[route].title);
        expect(pageMeta(route, lang).description, `${lang} ${route}`).not.toBe(PAGE_META[route].description);
      }
    }
  });

  it('leaves untranslated pages alone', () => {
    expect(pageMeta('/about', 'si')).toBe(PAGE_META['/about']);
  });
});

describe('language versions in HTML and the sitemap', () => {
  it('sets <html lang>, og:locale, canonical and reciprocal hreflang links', () => {
    const html = injectMeta(indexHtml, pageMeta('/animals', 'ta'));
    expect(html).toContain('<html lang="ta"');
    expect(html).toMatch(/property="og:locale"\s+content="ta_LK"/);
    expect(html).toContain('<link rel="canonical" href="https://pawconnect.lk/ta/animals"');
    for (const [lang, href] of [['en', '/animals'], ['si', '/si/animals'], ['ta', '/ta/animals'], ['x-default', '/animals']]) {
      expect(html).toContain(`<link rel="alternate" hreflang="${lang}" href="https://pawconnect.lk${href}" />`);
    }
    // The hero image preload stays on the home page in every language
    expect(injectMeta(indexHtml, pageMeta('/', 'si'))).toContain('/Hero.webp"');
  });

  it('lists every language version with its alternates', () => {
    const xml = buildSitemap(['/animals', '/about'], '2026-12-15');
    expect(xml).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');
    expect(xml.match(/<loc>/g)).toHaveLength(4);
    expect(xml).toContain('<loc>https://pawconnect.lk/si/animals</loc>');
    expect(xml.match(/hreflang="x-default" href="https:\/\/pawconnect\.lk\/animals"/g)).toHaveLength(3);
    expect(languageAlternates('/about')).toBeUndefined();
  });
});
