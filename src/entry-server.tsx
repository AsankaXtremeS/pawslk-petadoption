// Build-time prerender entry (see scripts/prerender.mjs). Renders a public page
// to HTML with the same components the browser uses, so crawlers that don't run
// JavaScript (Bing / ChatGPT search, Perplexity, link previews) see the real
// headings, text and links, and visitors see the page before the JS arrives.
// Listings come from the database at runtime, so they render in their loading
// state here, exactly like the browser's first render.
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { QueryClient } from '@tanstack/react-query';
import i18n, { i18nReady } from './i18n/config';
import { AppProviders, AppRoutes, preloadRoute } from './App';

export { PAGE_META, NOT_FOUND_META, pageMeta } from './lib/seo';
export { isLocalizedPath, localizePath } from './lib/langPath';
import { pageLangFromUrl } from './lib/langPath';
export { listingFiltersFor, prefetchScript } from './lib/listingPrefetch.js';
export { activeDistricts, buildSitemap, sitemapRoutes } from './lib/sitemap';

/** For the listing pages' inline prefetch. The publishable key is public (it is in the app bundle too). */
export const SUPABASE = {
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL as string,
  apiKey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string,
};

export async function render(url: string): Promise<string> {
  await i18nReady;
  // /si/... and /ta/... are rendered in Sinhala / Tamil, everything else in English
  const lang = pageLangFromUrl(url) ?? 'en';
  if (i18n.language !== lang) await i18n.changeLanguage(lang);
  await preloadRoute(url);
  // Queries never run during renderToString; retry: false avoids timers on the server.
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderToString(
    <AppProviders queryClient={queryClient}>
      <StaticRouter location={url}>
        <AppRoutes />
      </StaticRouter>
    </AppProviders>,
  );
}
