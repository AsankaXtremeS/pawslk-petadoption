import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, matchPath } from "react-router-dom";
import { Suspense, useEffect, useState, type ReactNode } from "react";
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
const Guides = lazyPage(() => import("./pages/Guides"));
const GuideArticle = lazyPage(() => import("./pages/GuideArticle"));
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
  ["/guides", Guides],
  ["/guides/:slug", GuideArticle],
];

/** Loads the page component for `pathname` (and NotFound for unknown paths) so rendering it doesn't suspend. */
export function preloadRoute(pathname: string): Promise<unknown> {
  const match = ROUTE_PAGES.find(([pattern]) => matchPath(pattern, pathname));
  const pages: { preload: () => Promise<unknown> }[] = [match ? match[1] : NotFound];
  // Browse and guide pages render NotFound for an unknown slug
  if (match?.[1] === BrowseAnimals || match?.[1] === GuideArticle) pages.push(NotFound);
  return Promise.all(pages.map((p) => p.preload()));
}

function LanguageSync() {
  const { i18n } = useTranslation();
  const { user } = useUser();

  // 1. Force English on very first visit (if no manual toggle saved yet),
  //    unless the link explicitly asks for a language (e.g. /login?lang=si)
  useEffect(() => {
    const hasInitialLang = localStorage.getItem('PawConnect_lang_initialized');
    if (!hasInitialLang) {
      const urlLang = new URLSearchParams(window.location.search).get('lang');
      i18n.changeLanguage(urlLang && ['en', 'si', 'ta'].includes(urlLang) ? urlLang : 'en');
      localStorage.setItem('PawConnect_lang_initialized', 'true');
    }
  }, [i18n]);

  // 2. Sync logged-in user's language preference
  useEffect(() => {
    if (user?.language && user.language !== i18n.language) {
      i18n.changeLanguage(user.language);
    }
  }, [user?.language, i18n]);

  return null;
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
          <Route path="/" element={<Index />} />
          <Route path="/animals" element={<BrowseAnimals />} />
          <Route path="/animals/:id" element={<AnimalDetail />} />
          {/* SEO landing pages — all render the browse page with a preset view */}
          <Route path="/adopt/dogs" element={<BrowseAnimals />} />
          <Route path="/adopt/cats" element={<BrowseAnimals />} />
          <Route path="/adopt/:district" element={<BrowseAnimals />} />
          <Route path="/lost-pets" element={<BrowseAnimals />} />
          <Route path="/lost-pets/:district" element={<BrowseAnimals />} />
          <Route path="/dashboard" element={<Dashboard />} />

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
          <Route path="/guides" element={<Guides />} />
          <Route path="/guides/:slug" element={<GuideArticle />} />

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
