import { createRoot, hydrateRoot } from "react-dom/client";
import App, { preloadRoute } from "./App.tsx";
import "./index.css";
import i18n, { i18nReady } from "./i18n/config";
import { redirectStrayRecoveryLink } from "./utils/recovery";
import { baseLang, isLocalizedPath, localizePath, pageLangFromUrl, splitLangPath } from "./lib/langPath";

// A reset link that landed on the wrong page (e.g. the Site URL) is sent on to /reset-password
redirectStrayRecoveryLink();

const container = document.getElementById("root")!;

/**
 * Translated pages have a URL per language (/animals, /si/animals, /ta/animals).
 * Before the first render, send old ?lang=si links and returning visitors who
 * chose Sinhala or Tamil from the English URL to their language's URL.
 */
function moveToPreferredLanguageUrl(): void {
  const { pathname, search, hash } = window.location;
  const { lang, path } = splitLangPath(pathname);
  if (lang || !isLocalizedPath(path)) return;
  const params = new URLSearchParams(search);
  const queryLang = params.get("lang");
  let want: string | undefined;
  if (queryLang !== null) {
    params.delete("lang");
    if (queryLang === "si" || queryLang === "ta") want = queryLang;
  } else {
    try {
      // Only a language the visitor chose before (not the browser default on a first visit)
      if (localStorage.getItem("PawConnect_lang_initialized")) {
        const saved = baseLang(localStorage.getItem("i18nextLng"));
        if (saved !== "en") want = saved;
      }
    } catch {
      // Storage blocked: stay on the English URL
    }
    if (!want) return;
  }
  const query = params.toString();
  window.history.replaceState(window.history.state, "", localizePath(path, want) + (query ? `?${query}` : "") + hash);
}

/**
 * Public pages are prerendered at build time (scripts/prerender.mjs) for a
 * logged-out visitor, in the page's language (data-ssr="en" | "si" | "ta").
 * Hydrate (reuse that DOM) when this visit renders the same thing; otherwise
 * render from scratch, which replaces it in one commit.
 */
function canHydrate(): boolean {
  if (!container.hasAttribute("data-ssr")) return false;
  const prerenderedLang = container.getAttribute("data-ssr") || "en";
  if (baseLang(i18n.resolvedLanguage || i18n.language) !== prerenderedLang) return false;
  try {
    if (localStorage.getItem("PawConnect_user")) return false;
  } catch {
    // Storage blocked: the visitor can't be logged in
  }
  return true;
}

async function start() {
  moveToPreferredLanguageUrl();
  await i18nReady.catch(() => undefined);
  // On translated pages the URL decides the language
  const urlLang = pageLangFromUrl(window.location.pathname);
  if (urlLang && baseLang(i18n.language) !== urlLang) await i18n.changeLanguage(urlLang).catch(() => undefined);
  // Load the current page's chunk first, so the first render is the real page, not a loading fallback
  await preloadRoute(window.location.pathname).catch(() => undefined);
  if (canHydrate()) {
    // A mismatch (e.g. data already cached) just makes React re-render on the client; don't log it as an error.
    hydrateRoot(container, <App />, { onRecoverableError: () => undefined });
  } else {
    createRoot(container).render(<App />);
  }
}

start();
