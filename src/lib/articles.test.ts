import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { articleHtml, parseArticle, parseInline } from './articleMarkup.js';
import {
  articleDataScript,
  articleLangs,
  articlePageBody,
  articlePath,
  getArticleMeta,
  readingMinutes,
  relatedArticles,
  type Article,
} from './articleCore.js';
import { fillShellMain, injectMeta } from './seo-core.js';
import { localizePath, pageLangFromUrl } from './langPath';

const indexHtml = readFileSync(resolve(__dirname, '../../index.html'), 'utf8');

const article: Article = {
  id: 'a1',
  slug: 'first-aid-for-dogs',
  title_en: 'First Aid for Dogs',
  description_en: 'What to do in the first minutes when your dog is hurt, before you reach a vet.',
  body_en: '## Stay calm\nKeep your dog **still**.\n\n- Check breathing\n- Call a vet\n\nSee [dogs for adoption](/adopt/dogs).',
  title_si: 'බල්ලන් සඳහා ප්‍රථමාධාර',
  description_si: 'ඔබේ බල්ලා තුවාල වූ විට පශු වෛද්‍යවරයා වෙත යාමට පෙර කළ යුතු දේ.',
  body_si: '## සන්සුන්ව සිටින්න\nඔබේ බල්ලා නිශ්චලව තබා ගන්න. පශු වෛද්‍යවරයෙකු අමතන්න.',
  title_ta: null,
  description_ta: null,
  body_ta: null,
  cover_url: 'https://res.cloudinary.com/demo/image/upload/v1/cover.jpg',
  published: true,
  published_at: '2026-12-16T00:00:00Z',
  created_at: '2026-12-16T00:00:00Z',
  updated_at: '2026-12-16T00:00:00Z',
};

describe('article text format', () => {
  it('parses headings, paragraphs and lists', () => {
    expect(parseArticle('## Title\nline one\nline two\n\n- a\n- b\n\n1. x\n2) y\n### Small')).toEqual([
      { type: 'h2', text: 'Title' },
      { type: 'p', text: 'line one line two' },
      { type: 'ul', items: ['a', 'b'] },
      { type: 'ol', items: ['x', 'y'] },
      { type: 'h3', text: 'Small' },
    ]);
  });

  it('only allows web and site links', () => {
    const source = '[ok](https://a.lk/x) [site](/adopt/dogs) [bad](javascript:alert(1)) [data](data:text/html,x) **b**';
    const pieces = parseInline(source);
    expect(pieces.filter((p) => p.t === 'a')).toEqual([
      { t: 'a', v: 'ok', href: 'https://a.lk/x' },
      { t: 'a', v: 'site', href: '/adopt/dogs' },
    ]);
    expect(pieces.filter((p) => p.t === 'b')).toEqual([{ t: 'b', v: 'b' }]);
    // Unsafe links stay as their original text
    expect(pieces.filter((p) => p.t === 'text').map((p) => p.v).join('')).toContain('[bad](javascript:alert(1)');
  });

  it('never outputs raw HTML from the text', () => {
    const html = articleHtml('<script>alert(1)</script>\n\n[x](https://a.lk/"onmouseover="y) <img src=x onerror=1>');
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toMatch(/href="[^"]*"onmouseover/);
  });
});

describe('article URLs and meta', () => {
  it('has a URL per written language', () => {
    expect(articleLangs(article)).toEqual(['en', 'si']);
    expect(articlePath(article.slug)).toBe('/articles/first-aid-for-dogs');
    expect(articlePath(article.slug, 'si')).toBe('/si/articles/first-aid-for-dogs');
    // Links to an article's language version are kept as written
    expect(localizePath('/si/articles/first-aid-for-dogs', 'en')).toBe('/si/articles/first-aid-for-dogs');
    expect(pageLangFromUrl('/si/articles/first-aid-for-dogs')).toBe('si');
    expect(pageLangFromUrl('/articles/first-aid-for-dogs')).toBeUndefined();
  });

  it('builds language-specific meta with hreflang alternates', () => {
    const meta = getArticleMeta(article, article.slug, 'si');
    expect(meta.title).toBe('බල්ලන් සඳහා ප්‍රථමාධාර | PawConnect');
    expect(meta.path).toBe('/si/articles/first-aid-for-dogs');
    expect(meta.locale).toBe('si');
    expect(meta.alternates).toEqual({ en: '/articles/first-aid-for-dogs', si: '/si/articles/first-aid-for-dogs' });
    expect(meta.image).toContain('c_fill,g_auto,w_1200,h_630');
    // Not translated into Tamil: not found
    expect(getArticleMeta(article, article.slug, 'ta').noindex).toBe(true);
    expect(getArticleMeta(null, 'missing').noindex).toBe(true);
  });

  it('renders the server page with meta, static article and data', () => {
    const html = fillShellMain(injectMeta(indexHtml, getArticleMeta(article, article.slug, 'en')), articlePageBody(article, 'en'));
    expect(html).toContain('<title>First Aid for Dogs | PawConnect</title>');
    expect(html).toContain('<link rel="canonical" href="https://pawconnect.lk/articles/first-aid-for-dogs"');
    expect(html).toContain('hreflang="si" href="https://pawconnect.lk/si/articles/first-aid-for-dogs"');
    expect(html).toMatch(/<h1[^>]*>First Aid for Dogs<\/h1>/);
    expect(html).toContain('<li>Check breathing</li>');
    expect(html).toContain('"@type":"Article"');
    expect(html).not.toContain('/Hero.webp"'); // hero preload only on the home page
    expect(articleDataScript({ ...article, body_en: '</script><script>alert(1)</script>' })).not.toContain('</script><script>');
  });
});

describe('related articles', () => {
  const english = { ...article, id: 'a2', slug: 'cat-care', title_si: null, description_si: null, body_si: null };
  it('leaves out the current article and puts ones in the page language first', () => {
    const related = relatedArticles([english, article], 'other-article', 'si');
    expect(related.map((r) => r.path)).toEqual(['/si/articles/first-aid-for-dogs', '/articles/cat-care']);
    expect(relatedArticles([english, article], 'cat-care', 'en').map((r) => r.path)).toEqual(['/articles/first-aid-for-dogs']);
  });
  it('links them in the server-rendered page and shows a reading time', () => {
    expect(articlePageBody(article, 'en', [english])).toContain('href="/articles/cat-care"');
    expect(readingMinutes('word '.repeat(1000))).toBe(5);
    expect(readingMinutes('')).toBe(1);
  });
});

describe('old /guides URLs', () => {
  const vercel = JSON.parse(readFileSync(resolve('vercel.json'), 'utf8'));
  it('redirect permanently to /articles (keeps search ranking)', () => {
    const redirects = Object.fromEntries(vercel.redirects.map((r: { source: string; destination: string; permanent: boolean }) => [r.source, [r.destination, r.permanent]]));
    expect(redirects['/guides']).toEqual(['/articles', true]);
    expect(redirects['/guides/:slug']).toEqual(['/articles/:slug', true]);
    expect(redirects['/si/guides/:slug']).toEqual(['/si/articles/:slug', true]);
    expect(redirects['/ta/guides/:slug']).toEqual(['/ta/articles/:slug', true]);
  });
});
