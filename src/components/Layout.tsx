import { lazy, Suspense, useEffect, useState } from 'react';
import { useLocation, useOutlet } from 'react-router-dom';
import { Link } from '@/components/LocalizedLink';
import { FaHome as Home, FaPaw as PawPrint, FaPlus as Plus, FaTachometerAlt as Gauge, FaSignOutAlt as LogOut, FaUser as UserIcon, FaExclamationCircle as ExclamationCircle } from 'react-icons/fa';
import { useUser } from '@/contexts/UserContext';
import { useTranslation } from 'react-i18next';
import LanguageSwitcher from './LanguageSwitcher';
import { FaPhoneAlt as Phone, FaEnvelope as Email, FaMapMarkerAlt as MapMarker, FaRegBell as Bell } from 'react-icons/fa';
import RecoveryEmailBanner from './RecoveryEmailBanner';
import { PageFallback } from './LoadingScreen';
import { CONTACT } from '@/lib/constants';
import { splitLangPath } from '@/lib/langPath';

// The bell pulls in the Radix popover and the Supabase notifications query. It
// loads once the browser is idle, so it doesn't compete with the page itself.
// Until then the same closed bell is shown, so nothing moves.
const NotificationDropdown = lazy(() => import('./NotificationDropdown'));
const BellPlaceholder = () => (
  <span className="relative p-2 rounded-full inline-flex" aria-hidden="true">
    <Bell className="h-5 w-5 text-foreground" />
  </span>
);

function useWhenIdle() {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    const done = () => setIdle(true);
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(done, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(done, 2000);
    return () => clearTimeout(id);
  }, []);
  return idle;
}

const Notifications = () => {
  const idle = useWhenIdle();
  if (!idle) return <BellPlaceholder />;
  return (
    <Suspense fallback={<BellPlaceholder />}>
      <NotificationDropdown />
    </Suspense>
  );
};

// Crawlable footer links to the main listing pages.
const findPetLinks = [
  { to: '/adopt/dogs', labelKey: 'browse.adoptDog' },
  { to: '/adopt/cats', labelKey: 'browse.adoptCat' },
  { to: '/lost-pets', labelKey: 'browse.lostTab' },
];
const footerDistricts = [
  { to: '/adopt/colombo', label: 'Colombo' },
  { to: '/adopt/gampaha', label: 'Gampaha' },
  { to: '/adopt/kandy', label: 'Kandy' },
  { to: '/adopt/galle', label: 'Galle' },
];

const isBrowsePath = (p: string) => p === '/animals' || p.startsWith('/adopt');
const isLostPath = (p: string) => p.startsWith('/lost-pets');
const isArticlesPath = (p: string) => p === '/articles' || p.startsWith('/articles/');

// Desktop header text links. Stats is linked from the footer only. About is
// only shown from 1280px: below that the Tamil labels don't fit (it's in the footer).
const headerLinks: { to: string; labelKey: string; isActive: (p: string) => boolean; wideOnly?: boolean }[] = [
  { to: '/animals', labelKey: 'nav.adopt', isActive: isBrowsePath },
  { to: '/lost-pets', labelKey: 'nav.lostPets', isActive: isLostPath },
  { to: '/articles', labelKey: 'nav.articles', isActive: isArticlesPath },
  { to: '/about', labelKey: 'nav.about', isActive: (p: string) => p === '/about', wideOnly: true },
];

// Mobile bottom tab bar (the profile/login tab is rendered after these).
const tabItems = [
  { to: '/', labelKey: 'nav.home', Icon: Home, isActive: (p: string) => p === '/' },
  { to: '/animals', labelKey: 'nav.adopt', Icon: PawPrint, isActive: isBrowsePath },
  { to: '/report', labelKey: 'nav.addNew', Icon: Plus, accent: true, isActive: (p: string) => p === '/report' },
  { to: '/lost-pets', labelKey: 'nav.lost', Icon: ExclamationCircle, isActive: isLostPath },
];

// Desktop footer "Platform" column.
const footerPlatformLinks = [
  { to: '/', labelKey: 'nav.home', Icon: Home },
  { to: '/animals', labelKey: 'nav.adopt', Icon: PawPrint },
  { to: '/report', labelKey: 'nav.addNew', Icon: Plus },
  { to: '/dashboard', labelKey: 'nav.stats', Icon: Gauge },
];

export default function Layout() {
  const { t } = useTranslation();
  const location = useLocation();
  // Path without the /si or /ta prefix, for the "current page" highlights
  const path = splitLangPath(location.pathname).path;
  const outlet = useOutlet();
  const { user, isRegistered, clearUser } = useUser();

  return (
    // Articles: light grey page behind white article cards
    <div className={`min-h-[100dvh] flex flex-col ${isArticlesPath(path) ? 'bg-gray-100 dark:bg-background' : 'bg-background'}`}>
      {/* Desktop header — hidden on mobile */}
      {/* Floating rounded bar. Articles: on a solid band, so text doesn't show around or through it while reading */}
      <header
        className={`hidden md:block sticky z-50 px-4 ${isArticlesPath(path) ? 'top-0 pt-3 pb-4 mb-6 bg-gray-100 dark:bg-background' : 'top-3 mb-10'}`}
      >
        <nav className="container max-w-6xl flex items-center justify-between gap-4 h-14 bg-white/70 backdrop-blur-xl border border-white/40 rounded-full pl-4 lg:pl-5 pr-2 shadow-[0_8px_32px_-4px_rgba(0,0,0,0.1)] ring-1 ring-black/5" aria-label="Main">
          <Link to="/" className="flex items-center gap-2 shrink-0 group transition-transform hover:scale-105 active:scale-95" aria-label="PawConnect home">
            <span className="w-8 h-8 rounded-full bg-primary flex items-center justify-center shadow-md group-hover:rotate-12 transition-all">
              <PawPrint className="h-4 w-4 text-primary-foreground" />
            </span>
            {/* Tablets (768-1023px) show just the logo so Sinhala/Tamil links fit */}
            <span className="hidden lg:inline font-heading text-xl font-black text-foreground tracking-tight">PawConnect</span>
          </Link>

          <div className="flex items-center gap-1 lg:gap-2 xl:gap-3">
            <ul className="flex items-center lg:gap-1 lg:mr-2">
              {headerLinks.map(link => {
                const active = link.isActive(path);
                return (
                  <li key={link.to} className={link.wideOnly ? 'hidden xl:list-item' : undefined}>
                    <Link
                      to={link.to}
                      aria-current={active ? 'page' : undefined}
                      className={`px-1.5 lg:px-2.5 xl:px-3 py-2 text-[13px] lg:text-sm font-semibold whitespace-nowrap transition-colors ${active ? 'text-primary' : 'text-slate-800 hover:text-primary'}`}
                    >
                      {t(link.labelKey)}
                    </Link>
                  </li>
                );
              })}
            </ul>

            <LanguageSwitcher />

            {isRegistered && user ? (
              <>
                <Notifications />
                <Link
                  to="/profile"
                  className="flex items-center gap-2 h-9 pl-1 pr-3 rounded-full hover:bg-muted/60 transition-colors"
                >
                  <span className="w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-[11px] font-black">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="text-sm font-semibold text-slate-800 whitespace-nowrap">{user.name.split(' ')[0]}</span>
                </Link>
                <button
                  onClick={clearUser}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                  title={t('common.logout')}
                  aria-label={t('common.logout')}
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </>
            ) : (
              <Link to="/login" className="px-1.5 lg:px-3 py-2 text-[13px] lg:text-sm font-bold text-primary hover:text-primary/80 whitespace-nowrap transition-colors">
                {t('nav.login')}
              </Link>
            )}

            <Link
              to="/report"
              className="inline-flex items-center h-10 px-3 lg:px-4 xl:px-5 rounded-full bg-primary text-primary-foreground text-[13px] lg:text-sm font-bold whitespace-nowrap shadow-sm hover:bg-primary/90 transition-colors"
            >
              {t('nav.postPet')}
            </Link>
          </div>
        </nav>
      </header>

      {/* Mobile top bar */}
      <div className="md:hidden sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-border/30 px-5 pt-3 pb-1">
        <div className="flex items-center justify-between h-11">
          <Link to="/" className="flex items-center active:scale-95 transition-transform" aria-label="Home">
            <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center shadow-sm">
              <PawPrint className="h-5.5 w-5.5 text-primary-foreground" />
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            {/* Articles */}
            <Link
              to="/articles"
              aria-current={isArticlesPath(path) ? 'page' : undefined}
              className={`whitespace-nowrap py-2 text-[13px] font-semibold transition-colors ${isArticlesPath(path) ? 'text-teal-700' : 'text-slate-800 hover:text-primary'}`}
            >
              {t('nav.articles')}
            </Link>
            <Notifications />
          </div>
        </div>
      </div>

      {/* Page content */}
      <main className="flex-1 pb-20 md:pb-0">
        <RecoveryEmailBanner />
        {/* CSS fade on route change (was framer-motion, which then had to load before any page could paint) */}
        <div key={location.pathname} className="motion-safe:animate-page-in">
          <Suspense fallback={<PageFallback />}>{outlet}</Suspense>
        </div>
      </main>

      {/* Footer — desktop only */}
      <footer className="hidden md:block bg-muted/30 border-t pt-10 pb-8">
        <div className="container max-w-7xl">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-8 mb-8">
            {/* Branding Column */}
            <div className="space-y-4">
              <Link to="/" className="flex items-center gap-2 group w-fit">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center transition-colors group-hover:bg-primary/20">
                  <PawPrint className="h-4.5 w-4.5 text-primary" />
                </div>
                <span className="font-heading text-lg font-bold text-foreground">PawConnect</span>
              </Link>
              <p className="text-[13px] text-muted-foreground leading-relaxed max-w-xs">
                PawConnect (pawconnect.lk) empowers communities across Sri Lanka to rescue, report, and adopt stray animals. Together, we find every pet a home.
              </p>
            </div>

            {/* Navigation Column */}
            <div className="space-y-4">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Platform</h4>
              <ul className="space-y-2">
                {footerPlatformLinks.map(item => (
                  <li key={item.to}>
                    <Link to={item.to} className="text-[13px] text-muted-foreground hover:text-primary transition-colors flex items-center gap-2">
                      <item.Icon className="h-3 w-3" />
                      {t(item.labelKey)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Find a Pet Column */}
            <div className="space-y-4">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{t('footer.findPet')}</h4>
              <ul className="space-y-2">
                {findPetLinks.map(item => (
                  <li key={item.to}>
                    <Link to={item.to} className="text-[13px] text-muted-foreground hover:text-primary transition-colors">{t(item.labelKey)}</Link>
                  </li>
                ))}
                {footerDistricts.map(item => (
                  <li key={item.to}>
                    <Link to={item.to} className="text-[13px] text-muted-foreground hover:text-primary transition-colors">Pets in {item.label}</Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Information Column */}
            <div className="space-y-4">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Resources</h4>
              <ul className="space-y-2">
                <li>
                  <Link to="/articles" className="text-[13px] text-muted-foreground hover:text-primary transition-colors">Articles</Link>
                </li>
                <li>
                  <Link to="/about" className="text-[13px] text-muted-foreground hover:text-primary transition-colors">About Us</Link>
                </li>
                <li>
                  <Link to="/contact" className="text-[13px] text-muted-foreground hover:text-primary transition-colors">Contact Us</Link>
                </li>
                <li>
                  <Link to="/privacy" className="text-[13px] text-muted-foreground hover:text-primary transition-colors">Privacy Policy</Link>
                </li>
              </ul>
            </div>

            {/* Contact Column */}
            <div className="space-y-4">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Contact</h4>
              <ul className="space-y-2 text-[13px] text-muted-foreground">
                <li className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-lg bg-primary/5 flex items-center justify-center text-primary shrink-0">
                    <MapMarker className="h-3.5 w-3.5" />
                  </div>
                  <span>{CONTACT.location}</span>
                </li>
                <li className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-lg bg-primary/5 flex items-center justify-center text-primary shrink-0">
                    <Email className="h-3.5 w-3.5" />
                  </div>
                  <span className="break-all">{CONTACT.email}</span>
                </li>
                <li className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-lg bg-primary/5 flex items-center justify-center text-primary shrink-0">
                    <Phone className="h-3.5 w-3.5" />
                  </div>
                  <span>{CONTACT.phone}</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Copyright Section */}
          <div className="pt-6 border-t flex flex-col md:flex-row items-center justify-between gap-4 text-[11px] text-muted-foreground font-medium">
            <div className="flex items-center gap-2">
              <span className="text-primary font-bold">PawConnect</span>
              <span>© {new Date().getFullYear()} All rights reserved.</span>
            </div>
            <div className="flex items-center gap-1">
              Developed & Maintained by <span className="text-foreground font-bold">Asanka Sampath</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile simple footer */}
      <footer className="md:hidden bg-muted/20 border-t py-8 px-6">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="flex items-center gap-2">
            <PawPrint className="h-4.5 w-4.5 text-primary" />
            <span className="font-heading font-bold text-base">PawConnect</span>
          </div>
          <p className="text-[11px] text-muted-foreground leading-relaxed max-w-xs">
            PawConnect (pawconnect.lk) empowers communities across Sri Lanka to rescue, report, and adopt stray animals.
          </p>
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-[11px] text-muted-foreground font-semibold">
            {findPetLinks.map(item => (
              <Link key={item.to} to={item.to} className="hover:text-primary transition-colors">{t(item.labelKey)}</Link>
            ))}
          </div>
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-[11px] text-muted-foreground font-semibold">
            <Link to="/dashboard" className="hover:text-primary transition-colors">{t('nav.stats')}</Link>
            <Link to="/articles" className="hover:text-primary transition-colors">Articles</Link>
            <Link to="/about" className="hover:text-primary transition-colors">About Us</Link>
            <Link to="/contact" className="hover:text-primary transition-colors">Contact Us</Link>
            <Link to="/privacy" className="hover:text-primary transition-colors">Privacy Policy</Link>
          </div>
          <div className="space-y-1 mt-2">
            <p className="text-[10px] text-muted-foreground font-medium">
              © {new Date().getFullYear()} All rights reserved.
            </p>
            <p className="text-[10px] text-muted-foreground">
              Developed by <span className="font-bold">Asanka Sampath</span>
            </p>
          </div>
        </div>
      </footer>

      {/* Mobile bottom tab bar */}
      <div className="md:hidden bottom-nav bg-white rounded-t-[32px] shadow-[0_-8px_32px_-6px_rgba(0,0,0,0.12)] border-t border-border/30 safe-bottom">
        <div className="flex items-end h-16 px-1 pb-1">
          {tabItems.map(({ to, labelKey, Icon, accent, isActive: matches }) => {
            const isActive = matches(path);

            if (accent) {
              return (
                <div key={to} className="flex-1 flex justify-center">
                  <Link to={to} className="flex flex-col items-center -mt-8" aria-label={t(labelKey)}>
                    <div className={`
                      w-14 h-14 rounded-2xl flex items-center justify-center shadow-2xl transition-all duration-300 transform-gpu
                      ${isActive ? 'bg-primary shadow-glow scale-110 -translate-y-1' : 'bg-primary shadow-lg hover:scale-105 active:scale-95'}
                    `}>
                      <Icon className="h-6 w-6 text-primary-foreground" />
                    </div>
                    <span className={`text-[10px] mt-2 font-black tracking-tight text-center w-full px-1 line-clamp-1 ${isActive ? 'text-teal-700' : 'text-muted-foreground'}`}>
                      {t(labelKey)}
                    </span>
                  </Link>
                </div>
              );
            }

            return (
              <div key={to} className="flex-1 flex justify-center h-full">
                <Link to={to} className="flex flex-col items-center justify-center w-full h-full py-1" aria-label={t(labelKey)}>
                  <div className={`
                    w-11 h-11 rounded-2xl flex items-center justify-center transition-all duration-200 active:scale-90
                    ${isActive ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted/50'}
                  `}>
                    <Icon className={`h-5 w-5 transition-transform ${isActive ? 'scale-110' : ''}`} />
                  </div>
                  <span className={`text-[10px] mt-1 font-bold text-center w-full px-1 line-clamp-1 ${isActive ? 'text-teal-700' : 'text-muted-foreground'}`}>
                    {t(labelKey)}
                  </span>
                </Link>
              </div>
            );
          })}

          <div className="flex-1 flex justify-center h-full">
            <Link to={isRegistered ? '/profile' : '/register'} className="flex flex-col items-center justify-center w-full h-full py-1">
              <div className={`
                w-11 h-11 rounded-2xl flex items-center justify-center transition-all duration-200 active:scale-90
                ${location.pathname === '/profile' ? 'bg-primary/10' : 'hover:bg-muted/50'}
              `}>
                {isRegistered && user ? (
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black transition-all shadow-sm
                    ${location.pathname === '/profile' ? 'bg-primary text-primary-foreground ring-4 ring-primary/10' : 'bg-muted text-muted-foreground'}
                  `}>
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                ) : (
                  <UserIcon className={`h-5 w-5 transition-colors ${location.pathname === '/profile' ? 'text-primary' : 'text-muted-foreground'}`} />
                )}
              </div>
              <span className={`text-[10px] mt-1 font-bold text-center w-full px-1 line-clamp-1 ${location.pathname === '/profile' ? 'text-teal-700' : 'text-muted-foreground'}`}>
                {isRegistered ? t('common.profile') : t('common.login')}
              </span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
