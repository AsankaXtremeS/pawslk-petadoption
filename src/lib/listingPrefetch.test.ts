// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { createClient } from '@supabase/supabase-js';
import {
  LISTING_SELECT,
  listingFiltersFor,
  listingKey,
  listingRestPath,
  prefetchScript,
  takeListingPrefetch,
} from './listingPrefetch.js';

const client = createClient('https://example.supabase.co', 'public-key');

/** The query useAnimals() builds with supabase-js for the same filters. */
function supabaseJsQuery(filters: { type?: string; status?: string; post_type?: string }) {
  let q = client
    .from('animals')
    .select('*, reaction_count:animal_reactions(count), comment_count:animal_comments(count)')
    .order('created_at', { ascending: false });
  if (filters.type && filters.type !== 'all') q = q.eq('type', filters.type);
  if (filters.status === 'adopted') q = q.eq('is_adopted', true);
  else if (filters.status === 'waiting') q = q.eq('is_adopted', false);
  if (filters.post_type && filters.post_type !== 'all') q = q.eq('post_type', filters.post_type);
  return (q as unknown as { url: URL }).url;
}

const params = (url: URL) => [...url.searchParams.entries()].sort();

describe('listingRestPath', () => {
  it.each(['/animals', '/adopt/dogs', '/adopt/cats', '/adopt/galle', '/lost-pets', '/lost-pets/kandy'])(
    'matches the supabase-js query for %s',
    (path) => {
      const { filters } = listingFiltersFor(path)!;
      const ours = new URL('https://example.supabase.co' + listingRestPath(filters));
      const theirs = supabaseJsQuery(filters);
      expect(ours.pathname).toBe(theirs.pathname);
      expect(params(ours)).toEqual(params(theirs));
    },
  );

  it('selects the same columns as useAnimals', () => {
    expect(LISTING_SELECT).toBe('*, reaction_count:animal_reactions(count), comment_count:animal_comments(count)'.replace(/\s/g, ''));
  });
});

describe('listingFiltersFor', () => {
  it('matches the filters BrowseAnimals uses', () => {
    expect(listingFiltersFor('/animals')).toEqual({ filters: { status: 'waiting', post_type: 'adopt' }, preloadPhotos: true });
    expect(listingFiltersFor('/adopt/dogs')?.filters.type).toBe('dog');
    // District pages filter on the client: same query, but their first rows aren't the first cards
    expect(listingFiltersFor('/adopt/galle')).toEqual({ filters: { status: 'waiting', post_type: 'adopt' }, preloadPhotos: false });
    expect(listingFiltersFor('/lost-pets/kandy')?.preloadPhotos).toBe(false);
    expect(listingFiltersFor('/')).toBeNull();
    expect(listingFiltersFor('/about')).toBeNull();
  });
});

describe('takeListingPrefetch', () => {
  afterEach(() => {
    (window as { __pcListing?: unknown }).__pcListing = undefined;
  });

  it('hands the prefetched rows to the matching query once', async () => {
    const rows = [{ id: 'a' }];
    (window as { __pcListing?: unknown }).__pcListing = {
      key: listingKey({ status: 'waiting', post_type: 'adopt' }),
      promise: Promise.resolve(rows),
    };
    // BrowseAnimals passes type: undefined for "all pets"
    expect(takeListingPrefetch({ type: undefined, status: 'waiting', search: undefined, post_type: 'lost' })).toBeNull();
    await expect(takeListingPrefetch({ type: undefined, status: 'waiting', search: undefined, post_type: 'adopt' })).resolves.toBe(rows);
    expect(takeListingPrefetch({ status: 'waiting', post_type: 'adopt' })).toBeNull();
  });

  it('is never used for searches', () => {
    (window as { __pcListing?: unknown }).__pcListing = { key: '|waiting|', promise: Promise.resolve([]) };
    expect(takeListingPrefetch({ status: 'waiting', search: 'galle' })).toBeNull();
  });
});

describe('prefetchScript', () => {
  it('is a self-contained script whose data cannot close the tag', () => {
    const html = prefetchScript({
      supabaseUrl: 'https://example.supabase.co',
      apiKey: 'k</script>',
      filters: { status: 'waiting', post_type: 'adopt' },
      preloadPhotos: true,
    });
    expect(html.startsWith('<script>')).toBe(true);
    expect(html.slice(8, -9)).not.toMatch(/<\/script/i);
    expect(html).toContain('k\\u003c/script>');
    expect(html).toContain('https://example.supabase.co/rest/v1/animals?select=');
  });
});
