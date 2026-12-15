// Starts a listing page's default database query from a small inline script in
// the page's HTML (added by scripts/prerender.mjs), in parallel with the app's
// JS download instead of after it, and preloads the first card photos as soon as
// the rows arrive. useAnimals() then uses that response instead of querying again.
//
// Plain JavaScript with no imports: used by the build (prerender), the inline
// script and the app. Types live in listingPrefetch.d.ts.

/** Same columns and counts as useAnimals() in src/hooks/useAnimals.ts. */
export const LISTING_SELECT = '*,reaction_count:animal_reactions(count),comment_count:animal_comments(count)';

/** Card photo widths and `sizes` (see AnimalCard). The preload must match them to be reused. */
export const CARD_WIDTHS = [280, 400, 560];
export const CARD_SIZES = '(max-width: 767px) 50vw, (max-width: 1023px) 33vw, 20vw';

/**
 * Default filters of a listing page, as BrowseAnimals passes them to useAnimals(),
 * or null for other paths. District pages run the all-districts query and filter
 * on the client, so their first rows aren't the first cards (no photo preload).
 */
export function listingFiltersFor(pathname) {
  const [, section, slug] = pathname.split('/');
  if (section === 'animals' && !slug) return { filters: { status: 'waiting', post_type: 'adopt' }, preloadPhotos: true };
  if (section === 'adopt' && (slug === 'dogs' || slug === 'cats')) {
    return { filters: { type: slug === 'dogs' ? 'dog' : 'cat', status: 'waiting', post_type: 'adopt' }, preloadPhotos: true };
  }
  if (section === 'adopt' && slug) return { filters: { status: 'waiting', post_type: 'adopt' }, preloadPhotos: false };
  if (section === 'lost-pets') return { filters: { status: 'waiting', post_type: 'lost' }, preloadPhotos: !slug };
  return null;
}

/**
 * Cache key for filters the prefetch can answer (no search or gender filter),
 * otherwise null. Undefined and 'all' mean the same thing, as in useAnimals().
 */
export function listingKey(filters) {
  if (!filters || filters.search || (filters.gender && filters.gender !== 'all')) return null;
  const pick = (v) => (v && v !== 'all' ? v : '');
  return [pick(filters.post_type), pick(filters.status), pick(filters.type)].join('|');
}

/** PostgREST path + query for `filters`, equivalent to the supabase-js query in useAnimals(). */
export function listingRestPath(filters) {
  const params = [`select=${encodeURIComponent(LISTING_SELECT)}`, 'order=created_at.desc'];
  if (filters.type && filters.type !== 'all') params.push(`type=eq.${encodeURIComponent(filters.type)}`);
  if (filters.status === 'adopted') params.push('is_adopted=eq.true');
  else if (filters.status === 'waiting') params.push('is_adopted=eq.false');
  if (filters.post_type && filters.post_type !== 'all') params.push(`post_type=eq.${encodeURIComponent(filters.post_type)}`);
  return `/rest/v1/animals?${params.join('&')}`;
}

/** The inline <script> for a listing page. Fails silently: the app then queries as usual. */
export function prefetchScript({ supabaseUrl, apiKey, filters, preloadPhotos }) {
  const config = {
    url: supabaseUrl + listingRestPath(filters),
    apiKey,
    key: listingKey(filters),
    photos: preloadPhotos ? 2 : 0,
    widths: CARD_WIDTHS,
    sizes: CARD_SIZES,
  };
  // Kept ES5-ish and dependency-free: it runs before any bundle has loaded.
  const code = `(function(c){try{
var p=fetch(c.url,{headers:{apikey:c.apiKey}}).then(function(r){if(!r.ok)throw new Error(r.status);return r.json();});
window.__pcListing={key:c.key,promise:p};p.catch(function(){});
if(!c.photos)return;
p.then(function(rows){rows.slice(0,c.photos).forEach(function(a){var u=a.photo_url;
try{var j=JSON.parse(u);if(Array.isArray(j))u=j[0];}catch(e){}
if(typeof u!=='string'||u.indexOf('cloudinary.com')<0||u.indexOf('/upload/')<0)return;
var t=function(w){return u.replace('/upload/','/upload/w_'+w+',c_fill,g_auto,f_auto,q_auto/');};
var l=document.createElement('link');l.rel='preload';l.as='image';l.setAttribute('fetchpriority','high');
l.setAttribute('imagesrcset',c.widths.map(function(w){return t(w)+' '+w+'w';}).join(', '));
l.setAttribute('imagesizes',c.sizes);l.href=t(400);document.head.appendChild(l);});}).catch(function(){});
}catch(e){}})(${JSON.stringify(config).replace(/</g, '\\u003c')});`;
  return `<script>${code}</script>`;
}

/**
 * The prefetched rows for `filters`, once (later calls query normally), or
 * null when the page didn't prefetch these filters.
 */
export function takeListingPrefetch(filters) {
  if (typeof window === 'undefined') return null;
  const pre = window.__pcListing;
  const key = listingKey(filters);
  if (!pre || !key || pre.key !== key) return null;
  window.__pcListing = undefined;
  return pre.promise;
}
