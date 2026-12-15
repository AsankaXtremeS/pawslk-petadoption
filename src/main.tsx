import { createRoot, hydrateRoot } from "react-dom/client";
import App, { preloadRoute } from "./App.tsx";
import "./index.css";
import i18n, { i18nReady } from "./i18n/config";
import { redirectStrayRecoveryLink } from "./utils/recovery";

// A reset link that landed on the wrong page (e.g. the Site URL) is sent on to /reset-password
redirectStrayRecoveryLink();

const container = document.getElementById("root")!;

/**
 * Public pages are prerendered at build time (scripts/prerender.mjs) in English
 * for a logged-out visitor. Hydrate (reuse that DOM) when this visit renders the
 * same thing; otherwise render from scratch, which replaces it in one commit.
 */
function canHydrate(): boolean {
  if (!container.hasAttribute("data-ssr")) return false;
  if ((i18n.resolvedLanguage || i18n.language || "en").split("-")[0] !== "en") return false;
  try {
    if (localStorage.getItem("PawConnect_user")) return false;
  } catch {
    // Storage blocked: the visitor can't be logged in
  }
  return true;
}

async function start() {
  // Wait for the language (si/ta load on demand) and the current page's chunk, so the
  // first render is the real page rather than a flash of English or a loading fallback.
  await Promise.all([i18nReady.catch(() => undefined), preloadRoute(window.location.pathname).catch(() => undefined)]);
  if (canHydrate()) {
    // A mismatch (e.g. data already cached) just makes React re-render on the client; don't log it as an error.
    hydrateRoot(container, <App />, { onRecoverableError: () => undefined });
  } else {
    createRoot(container).render(<App />);
  }
}

start();
