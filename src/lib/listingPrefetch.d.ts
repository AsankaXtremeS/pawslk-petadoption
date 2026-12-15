// Types for listingPrefetch.js (plain JS so the build script can import it too).

export interface ListingFilters {
  type?: string;
  gender?: string;
  status?: string;
  search?: string;
  post_type?: string;
}

export const LISTING_SELECT: string;
export const CARD_WIDTHS: number[];
export const CARD_SIZES: string;

export function listingFiltersFor(pathname: string): { filters: ListingFilters; preloadPhotos: boolean } | null;
export function listingKey(filters: ListingFilters | undefined): string | null;
export function listingRestPath(filters: ListingFilters): string;
export function prefetchScript(options: { supabaseUrl: string; apiKey: string; filters: ListingFilters; preloadPhotos: boolean }): string;
/** Raw PostgREST rows (counts not yet flattened). */
export function takeListingPrefetch(filters: ListingFilters | undefined): Promise<Record<string, unknown>[]> | null;
