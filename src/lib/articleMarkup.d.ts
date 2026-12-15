// Types for articleMarkup.js (plain JS so Vercel functions can import it).

export type InlinePiece = { t: 'text'; v: string } | { t: 'b'; v: string } | { t: 'a'; v: string; href: string };
export type ArticleBlock = { type: 'h2' | 'h3' | 'p'; text: string } | { type: 'ul' | 'ol'; items: string[] };

export function parseInline(text: string): InlinePiece[];
export function parseArticle(source: string | null | undefined): ArticleBlock[];
export function articleHtml(source: string | null | undefined): string;
