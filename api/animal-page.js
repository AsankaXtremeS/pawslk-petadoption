// Vercel Function: serves /animals/:id (see rewrite in vercel.json).
//
// WhatsApp, Facebook and other link-preview bots don't run JavaScript, so the
// plain SPA shell would show the homepage title and image for every shared
// pet. This returns the app shell with that pet's title, description, photo,
// canonical URL and breadcrumb data baked in, a real 404 status for listings
// that don't exist, the pet's photo/heading/description as static HTML (for
// crawlers, and for visitors until the JS loads), and the pet row as JSON so the
// app renders the full page on its first render (see useAnimal).

import { animalDataScript, animalPageBody, fillShellMain, getAnimalMeta, injectMeta } from '../src/lib/seo-core.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The built app shell (dist/app-shell.html, written by scripts/prerender.mjs:
// index.html without any page content), fetched once per function instance.
// Not "/": that is now the prerendered home page. Each deployment has its own
// instances, so this never serves a shell from an older deploy.
let shellCache = null;

async function getShell(origin, cookie) {
  if (shellCache) return shellCache;
  // Forward the visitor's cookie so this also works on protected preview deployments.
  const res = await fetch(`${origin}/app-shell`, { headers: cookie ? { cookie } : {} });
  if (!res.ok) throw new Error(`App shell responded ${res.status}`);
  shellCache = await res.text();
  return shellCache;
}

async function fetchAnimal(id) {
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const apiKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!supabaseUrl || !apiKey) throw new Error('Supabase env vars are not configured');
  // Same columns as useAnimal() in src/hooks/useAnimals.ts, so the row can be handed to the app as-is
  const select = encodeURIComponent('*,reaction_count:animal_reactions(count),comment_count:animal_comments(count)');
  const res = await fetch(`${supabaseUrl}/rest/v1/animals?id=eq.${id}&select=${select}&limit=1`, {
    headers: { apikey: apiKey },
  });
  if (!res.ok) throw new Error(`Supabase responded ${res.status}`);
  const rows = await res.json();
  const row = rows[0];
  if (!row) return null;
  return {
    ...row,
    reaction_count: row.reaction_count?.[0]?.count || 0,
    comment_count: row.comment_count?.[0]?.count || 0,
  };
}

/** Pet page HTML: meta tags, the static pet content in <main>, and the row for the app. */
function animalPage(shell, animal, id) {
  const html = fillShellMain(injectMeta(shell, getAnimalMeta(animal, id)), animalPageBody(animal, id));
  return html.replace('</body>', `  ${animalDataScript(animal)}\n  </body>`);
}

const htmlResponse = (body, status, cacheControl) =>
  new Response(body, {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': cacheControl },
  });

export async function GET(request) {
  const url = new URL(request.url);
  const id = url.searchParams.get('id') || url.pathname.split('/').filter(Boolean).pop() || '';

  let shell;
  try {
    shell = await getShell(url.origin, request.headers.get('cookie'));
  } catch (err) {
    console.error('animal-page: could not load app shell:', err);
    return new Response('Service temporarily unavailable', {
      status: 503,
      headers: { 'Retry-After': '60', 'Cache-Control': 'no-store' },
    });
  }

  if (!UUID_RE.test(id)) {
    return htmlResponse(injectMeta(shell, getAnimalMeta(null, encodeURIComponent(id))), 404, 'public, s-maxage=3600');
  }

  try {
    const animal = await fetchAnimal(id);
    if (!animal) {
      return htmlResponse(injectMeta(shell, getAnimalMeta(null, id)), 404, 'public, s-maxage=60');
    }
    // Short CDN cache: adoption status and descriptions change.
    return htmlResponse(
      animalPage(shell, animal, id),
      200,
      'public, s-maxage=300, stale-while-revalidate=3600',
    );
  } catch (err) {
    // Database unreachable: still serve the page (the app loads the data itself),
    // with a correct canonical URL, and don't cache it.
    console.error('animal-page: serving shell without animal data:', err);
    const meta = {
      title: 'Pet Details | PawConnect',
      description: 'Dogs and cats for adoption and lost pet alerts across Sri Lanka on PawConnect.',
      path: `/animals/${id}`,
    };
    return htmlResponse(injectMeta(shell, meta), 200, 'no-store');
  }
}

// Link checkers and some crawlers use HEAD: same status and headers as GET, no body.
export async function HEAD(request) {
  const res = await GET(request);
  return new Response(null, { status: res.status, headers: res.headers });
}
