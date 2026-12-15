// Types for articleCore.js (plain JS so Vercel functions can import it).
import type { PageMeta } from './seo-core';

export type ArticleLang = 'en' | 'si' | 'ta';

/** A row of public.articles (supabase/migrations/20261216000000_add_articles.sql). */
export interface Article {
  id: string;
  slug: string;
  title_en: string;
  description_en: string;
  body_en: string;
  title_si: string | null;
  description_si: string | null;
  body_si: string | null;
  title_ta: string | null;
  description_ta: string | null;
  body_ta: string | null;
  cover_url: string | null;
  published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  author_id?: string | null;
}

export const ARTICLE_LANGS: ArticleLang[];
export const ARTICLE_DATA_ID: string;
export function articleLangs(a: Partial<Article> | null | undefined): ArticleLang[];
export function articlePath(slug: string, lang?: ArticleLang | string): string;
export function articleText(a: Partial<Article>, lang?: ArticleLang | string): { title?: string; description?: string; body?: string };
export function articleCoverUrl(url: string | null | undefined): string | undefined;
export function articleThumbUrl(url: string | null | undefined): string | undefined;
export function getArticleMeta(a: Article | null | undefined, slug: string, lang?: ArticleLang | string): PageMeta;
export function articleJsonLd(a: Article, lang?: ArticleLang | string): Record<string, unknown>;
export function jsonLdScript(data: unknown): string;
export function articlePageBody(a: Article, lang?: ArticleLang | string, related?: Partial<Article>[]): string;
export function readingMinutes(body: string | null | undefined): number;
export interface RelatedArticle { key: string; path: string; lang: ArticleLang; title?: string; description?: string; thumb?: string }
export function relatedArticles(list: Partial<Article>[] | null | undefined, currentSlug: string, lang?: ArticleLang | string, limit?: number): RelatedArticle[];
export function articleDataScript(a: Article): string;
