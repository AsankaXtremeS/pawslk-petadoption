import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, matchPath, useLocation, useNavigate } from "react-router-dom";
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { baseLang, localizePath, pageLangFromUrl, splitLangPath } from "@/lib/langPath";
import { Toaster as Sonner } from "@/components/ui/sonner";
import Layout from "@/components/Layout";
import ProtectedRoute from "@/components/ProtectedRoute";
import LoadingScreen from "@/components/LoadingScreen";
import { lazyPage } from "@/lib/lazyPage";
import { UserProvider, useUser } from "@/contexts/UserContext";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { useTranslation } from "react-i18next";

// Lazy-loaded pages. lazyPage() adds preload(), used to load the current page
// before the first render (see preloadRoute) and by the build-time prerender.
const Index = lazyPage(() => import("./pages/Index"));
const BrowseAnimals = lazyPage(() => import("./pages/BrowseAnimals"));
const AnimalDetail = lazyPage(() => import("./pages/AnimalDetail"));
const ReportStray = lazyPage(() => import("./pages/ReportStray"));
const Dashboard = lazyPage(() => import("./pages/Dashboard"));
const Profile = lazyPage(() => import("./pages/Profile"));
const Notifications = lazyPage(() => import("./pages/Notifications"));
const LoginPage = lazyPage(() => import("./pages/LoginPage"));
const RegisterPage = lazyPage(() => import("./pages/RegisterPage"));
const ResetPassword = lazyPage(() => import("./pages/ResetPassword"));
const AboutUs = lazyPage(() => import("./pages/AboutUs"));
const ContactUs = lazyPage(() => import("./pages/ContactUs"));
const PrivacyPolicy = lazyPage(() => import("./pages/PrivacyPolicy"));
const Articles = lazyPage(() => import("./pages/Articles"));
const ArticlePage = lazyPage(() => import("./pages/ArticlePage"));
const AdminArticles = lazyPage(() => import("./pages/AdminArticles"));
const NotFound = lazyPage(() => import("./pages/NotFound"));

/** Path patterns → page, in the same order as <AppRoutes>. Used only for preloading. */
const ROUTE_PAGES: [string, { preload: () => Promise<unknown> }][] = [
  ["/login", LoginPage],
  ["/register", RegisterPage],
  ["/reset-password", ResetPassword],
  ["/", Index],
  ["/animals", BrowseAnimals],
  ["/animals/:id", AnimalDetail],
  ["/adopt/:slug", BrowseAnimals],
  ["/lost-pets", BrowseAnimals],
  ["/lost-pets/:district", BrowseAnimals],
  ["/dashboard", Dashboard],
  ["/report", ReportStray],
  ["/profile", Profile],
  ["/notifications", Notifications],
  ["/about", AboutUs],
  ["/contact", ContactUs],
  ["/privacy", PrivacyPolicy],
  ["/articles", Articles],
  ["/articles/:slug", ArticlePage],
  ["/admin/articles", AdminArticles],
];

/** Loads the page component for `pathname` (and NotFound for unknown paths) so rendering it doesn't suspend. */
export function preloadRoute(pathname: string): Promise<unknown> {
  const { path } = splitLangPath(pathname);
  const match = ROUTE_PAGES.find(([pattern]) => matchPath(pattern, path));
  const pages: { preload: () => Promise<unknown> }[] = [match ? match[1] : NotFound];
  // Browse and article pages render NotFound for an unknown slug
  if (match?.[1] === BrowseAnimals || match?.[1] === ArticlePage) pages.push(NotFound);
  return Promise.all(pages.map((p) => p.preload()));
}

function LanguageSync() {
  const { i18n } = useTranslation();
  const { user } = useUser();
  const { pathname, search, hash } = useLocation();
  const navigate = useNavigate();

  // 1. Translated pages (/, /animals, /adopt/..., /lost-pets..., /dashboard): the URL
  //    decides the language (/si/... Sinhala, /ta/... Tamil, no prefix English).
  const urlLang = pageLangFromUrl(pathname);
  useEffect(() => {
    if (urlLang && baseLang(i18n.language) !== urlLang) i18n.changeLanguage(urlLang);
  }, [urlLang, i18n]);

  // 2. Other pages, very first visit: English unless the link asks for a language (e.g. /login?lang=si)
  useEffect(() => {
    const hasInitialLang = localStorage.getItem('PawConnect_lang_initialized');
    if (!hasInitialLang) {
      if (!pageLangFromUrl(window.location.pathname)) {
        const queryLang = new URLSearchParams(window.location.search).get('lang');
        i18n.changeLanguage(queryLang && ['en', 'si', 'ta'].includes(queryLang) ? queryLang : 'en');
      }
      localStorage.setItem('PawConnect_lang_initialized', 'true');
    }
  }, [i18n]);

  // 3. A logged-in user's saved language (e.g. right after logging in). On a
  //    translated page that means moving to the URL for that language.
  const lastUserLang = useRef(user?.language);
  useEffect(() => {
    const lang = user?.language;
    const changed = lang !== lastUserLang.current;
    lastUserLang.current = lang;
    if (!lang || !changed || baseLang(i18n.language) === lang) return;
    if (pageLangFromUrl(pathname)) navigate(localizePath(splitLangPath(pathname).path, lang) + search + hash, { replace: true });
    else i18n.changeLanguage(lang);
    // Only when the saved language changes; pathname is read at that moment
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.language]);

  return null;
}

/** The same routes under /si and /ta: translated pages only (see LOCALIZED_PAGES in src/lib/langPath.ts). */
function localized(path: string, element: ReactNode) {
  return ["", "/si", "/ta"].map((prefix) => (
    <Route key={prefix + path} path={prefix + (path === "/" ? "" : path) || "/"} element={element} />
  ));
}

/** The route tree, shared by the browser app and the build-time prerender (src/entry-server.tsx). */
export function AppRoutes() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <Routes>
        {/* Auth pages — rendered WITHOUT the main Layout (full-screen) */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* Main app pages — rendered WITH the Layout (navbar, footer, bottom tabs).
            Layout has its own Suspense around the page, so the header stays on screen while a page chunk loads. */}
        <Route element={<Layout />}>
          {/* Public routes — accessible to everyone */}
          {localized("/", <Index />)}
          {localized("/animals", <BrowseAnimals />)}
          <Route path="/animals/:id" element={<AnimalDetail />} />
          {/* SEO landing pages — all render the browse page with a preset view */}
          {localized("/adopt/:district", <BrowseAnimals />)}
          {localized("/lost-pets", <BrowseAnimals />)}
          {localized("/lost-pets/:district", <BrowseAnimals />)}
          {localized("/dashboard", <Dashboard />)}

          {/* Protected routes — require authentication */}
          <Route
            path="/report"
            element={
              <ProtectedRoute>
                <ReportStray />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />

          <Route
            path="/notifications"
            element={
              <ProtectedRoute>
                <Notifications />
              </ProtectedRoute>
            }
          />

          {/* Information Pages */}
          <Route path="/about" element={<AboutUs />} />
          <Route path="/contact" element={<ContactUs />} />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/articles" element={<Articles />} />
          <Route path="/articles/:slug" element={<ArticlePage />} />
          {/* Articles written at /admin/articles can have Sinhala / Tamil versions */}
          <Route path="/si/articles/:slug" element={<ArticlePage />} />
          <Route path="/ta/articles/:slug" element={<ArticlePage />} />
          <Route
            path="/admin/articles"
            element={
              <ProtectedRoute>
                <AdminArticles />
              </ProtectedRoute>
            }
          />

          {/* Catch-all */}
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}

/** Providers shared by the browser app and the prerender. `router` wraps the routes. */
export function AppProviders({ queryClient, children }: { queryClient: QueryClient; children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <Sonner />
      <UserProvider>
        {children}
        <Analytics />
        <SpeedInsights />
      </UserProvider>
    </QueryClientProvider>
  );
}

const App = () => {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <AppProviders queryClient={queryClient}>
      <BrowserRouter>
        <LanguageSync />
        <AppRoutes />
      </BrowserRouter>
    </AppProviders>
  );
};

export default App;
