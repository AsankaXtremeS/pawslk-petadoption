// Types for seo-core.js (kept as plain JS so Vercel functions can import it).

export interface Crumb {
  name: string;
  /** Site path, e.g. "/adopt/dogs". */
  path: string;
}

export interface PageMeta {
  title: string;
  description: string;
  /** Canonical path, e.g. "/animals". Defaults to the current pathname. */
  path?: string;
  /** Absolute image URL for social previews. */
  image?: string;
  type?: 'website' | 'article';
  noindex?: boolean;
  /** Emitted as BreadcrumbList structured data. */
  breadcrumbs?: Crumb[];
  /** Server HTML only: the page's LCP image, emitted as <link rel="preload" fetchpriority="high">. */
  preloadImage?: string;
  /** Language of the page (<html lang>, og:locale). */
  locale?: 'en' | 'si' | 'ta';
  /** Paths of the same page in each language, emitted as hreflang alternates. */
  alternates?: Partial<Record<'en' | 'si' | 'ta', string>>;
}

export interface AnimalSeoFields {
  type: string;
  post_type?: string | null;
  is_adopted: boolean;
  adopted_at?: string | null;
  location_name: string;
  description: string | null;
  photo_url: string | null;
}

export const SITE_URL: string;
export const SITE_NAME: string;
export const DEFAULT_IMAGE: string;
export const INDEX_ROBOTS: string;
export const NOINDEX_ROBOTS: string;
export const PAGE_JSONLD_ID: string;
export const HOME_CRUMB: Crumb;
export const ADOPT_CRUMB: Crumb;

export function absoluteUrl(path: string): string;
export function truncate(text: string, max?: number): string;
export function firstPhoto(photoUrl: string | null | undefined): string | undefined;
export function socialImageUrl(url: string | null | undefined): string | undefined;
export function detailPhotoUrl(url: string | null | undefined): string | undefined;
export function isSocialSized(url: string | undefined): boolean;
export function breadcrumbJsonLd(crumbs: Crumb[]): Record<string, unknown>;
export function pageJsonLdScript(crumbs: Crumb[]): string;
export function animalCategory(animal: Pick<AnimalSeoFields, 'type' | 'post_type'>): Crumb;
export const CLOSED_NOINDEX_DAYS: number;
export function isLongClosed(animal: Pick<AnimalSeoFields, 'is_adopted' | 'adopted_at'> | null | undefined, now?: number): boolean;
export function getAnimalMeta(animal: AnimalSeoFields | null | undefined, id: string): PageMeta;
export function injectMeta(html: string, meta: PageMeta): string;
export const OG_LOCALES: Record<'en' | 'si' | 'ta', string>;
export function alternateLinks(alternates: PageMeta['alternates']): string;
export const ANIMAL_DATA_ID: string;
export function animalDataScript(animal: unknown): string;
export function animalPageBody(animal: AnimalSeoFields, id: string): string;
export function fillShellMain(html: string, body: string): string;
