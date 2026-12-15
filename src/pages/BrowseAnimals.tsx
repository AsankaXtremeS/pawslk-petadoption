import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { Link, useNavigate } from '@/components/LocalizedLink';
import { useAnimals } from '@/hooks/useAnimals';
import AnimalCard from '@/components/AnimalCard';
import EmptyState from '@/components/EmptyState';
import CityAutocomplete from '@/components/CityAutocomplete';
import {
  FaCalendarAlt as Calendar,
  FaMapMarkerAlt as MapPin,
  FaPaw as PawPrint,
  FaRedoAlt as Reset,
  FaRegHeart as Heart,
  FaSearch as Search,
  FaTag as Tag,
} from 'react-icons/fa';
import FilterDropdown from '@/components/browse/FilterDropdown';
import { useTranslation } from 'react-i18next';
import { usePageMeta } from '@/hooks/usePageMeta';
import { DISTRICTS, findDistrict, pageMeta, type PageMeta } from '@/lib/seo';
import { districtOf } from '@/utils/districtMatch';
import { districtAboutValues, districtName as localDistrictName } from '@/lib/districtInfo';
import { splitLangPath } from '@/lib/langPath';
import NotFound from './NotFound';

/**
 * One listing page per indexable URL, so each can rank on its own:
 *   /animals            all pets for adoption
 *   /adopt/dogs|cats    one species
 *   /adopt/:district    pets for adoption (incl. reported strays) in a district, e.g. /adopt/galle
 *   /lost-pets          lost & found alerts
 *   /lost-pets/:district  lost & found alerts in a district
 */
type BrowsePage = {
  path: string;
  postType: 'adopt' | 'lost';
  species?: 'dog' | 'cat';
  district?: { name: string; slug: string };
};

function resolvePage(pathname: string, slug: string | undefined): BrowsePage | null {
  if (pathname.startsWith('/lost-pets/')) {
    const district = findDistrict(slug?.toLowerCase());
    return district ? { path: `/lost-pets/${district.slug}`, postType: 'lost', district } : null;
  }
  if (pathname.startsWith('/lost-pets')) return { path: '/lost-pets', postType: 'lost' };
  if (pathname.startsWith('/adopt/dogs')) return { path: '/adopt/dogs', postType: 'adopt', species: 'dog' };
  if (pathname.startsWith('/adopt/cats')) return { path: '/adopt/cats', postType: 'adopt', species: 'cat' };
  if (pathname.startsWith('/adopt/')) {
    const district = findDistrict(slug?.toLowerCase());
    return district ? { path: `/adopt/${district.slug}`, postType: 'adopt', district } : null;
  }
  return { path: '/animals', postType: 'adopt' };
}

export default function BrowseAnimals() {
  const { pathname } = useLocation();
  const { district } = useParams<{ district?: string }>();
  // /si/adopt/galle and /adopt/galle are the same page in another language
  const page = resolvePage(splitLangPath(pathname).path, district);
  if (!page) return <NotFound />;
  // Keyed by page so filters reset when moving between listing pages.
  return <BrowseView key={page.path} page={page} />;
}

/** Crawlable links to every listing page (species, lost pets, all 25 districts) plus a report CTA. */
function ExploreLinks({ page }: { page: BrowsePage }) {
  const { t, i18n } = useTranslation();
  // District pages: a short local intro (province and main towns) so the 25 pages aren't near-duplicates
  const about = page.district && districtAboutValues(page.district.slug, i18n?.language);
  const current = page.path;
  const lost = page.postType === 'lost';
  const districtBase = lost ? '/lost-pets' : '/adopt';
  const linkClass = (to: string) =>
    `text-xs font-semibold px-3 py-1.5 rounded-full border transition-colors ${
      to === current
        ? 'bg-primary text-primary-foreground border-primary'
        : 'border-border bg-card text-muted-foreground hover:text-primary hover:border-primary/40'
    }`;
  return (
    <nav aria-labelledby="explore-heading" className="mt-12 pt-8 border-t border-border/50 space-y-5">
      {about && (
        <p className="text-sm text-muted-foreground leading-relaxed max-w-3xl">
          {t(page.postType === 'lost' ? 'browse.lostDistrictAbout' : 'browse.districtAbout', about)}
        </p>
      )}
      <h2 id="explore-heading" className="text-lg md:text-xl font-heading font-bold">{t('browse.exploreTitle')}</h2>
      <div className="flex flex-wrap gap-2">
        <Link to="/adopt/dogs" className={linkClass('/adopt/dogs')}>{t('browse.adoptDog')}</Link>
        <Link to="/adopt/cats" className={linkClass('/adopt/cats')}>{t('browse.adoptCat')}</Link>
        <Link to="/lost-pets" className={linkClass('/lost-pets')}>{t('browse.lostTab')}</Link>
        <Link
          to={lost ? '/report?type=lost' : '/report'}
          className="text-xs font-bold px-3 py-1.5 rounded-full border border-rose-500/30 bg-rose-500/5 text-rose-700 hover:bg-rose-500/10 transition-colors"
        >
          {t('browse.reportCta')}
        </Link>
      </div>
      <h3 className="text-sm font-bold text-muted-foreground">{lost ? t('browse.lostByDistrict') : t('browse.byDistrict')}</h3>
      <ul className="flex flex-wrap gap-2">
        {DISTRICTS.map(({ name, slug }) => (
          <li key={slug}>
            <Link to={`${districtBase}/${slug}`} className={linkClass(`${districtBase}/${slug}`)}>{localDistrictName(slug, i18n?.language) ?? name}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * Cards rendered at first, and added per scroll step. Rendering all ~100 cards at
 * once kept phones busy for close to a second (Lighthouse "Total Blocking Time").
 */
const CARD_BATCH = 20;

/** Shows `step` more items each time the sentinel element nears the viewport. */
function useIncrementalCount(total: number, step: number, resetKey: string) {
  const [count, setCount] = useState(step);
  const sentinelRef = useRef<HTMLDivElement>(null);
  useEffect(() => setCount(step), [resetKey, step]);
  const hasMore = count < total;
  useEffect(() => {
    const el = sentinelRef.current;
    if (!hasMore || !el) return;
    // No IntersectionObserver (very old browsers, tests): just show everything
    if (typeof IntersectionObserver === 'undefined') {
      setCount(total);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setCount((c) => c + step);
      },
      { rootMargin: '800px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, count, total, step]);
  return { count, hasMore, sentinelRef };
}

function BrowseView({ page }: { page: BrowsePage }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const postType = page.postType;
  // On /animals, /adopt/dogs and /adopt/cats the species filter *is* the page, so
  // changing it navigates to that page. Elsewhere it's an ordinary filter.
  const typeLocked = postType === 'adopt' && !page.district;
  const [typeState, setTypeState] = useState<string>(page.species ?? 'all');
  const type = typeLocked ? (page.species ?? 'all') : typeState;
  const onTypeChange = (value: string) => {
    if (!typeLocked) return setTypeState(value);
    navigate(value === 'dog' ? '/adopt/dogs' : value === 'cat' ? '/adopt/cats' : '/animals');
  };
  const [status, setStatus] = useState('waiting');
  /** 'any' or a number of days back from today */
  const [period, setPeriod] = useState('any');
  /** Applied search (runs the query) vs. what is typed in the box */
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState('');

  const { data: allAnimals, isLoading } = useAnimals({
    type: type !== 'all' ? type : undefined,
    status: status !== 'all' ? status : undefined,
    search: search || undefined,
    post_type: postType,
  });
  // Locations are free text ("Kulupana, horana", "මාලබේ"), so district pages match them client-side.
  const districtName = page.district?.name;
  const animals = useMemo(() => {
    let list = allAnimals;
    if (districtName) list = list?.filter((a) => districtOf(a.location_name) === districtName);
    if (period !== 'any') {
      const cutoff = Date.now() - Number(period) * 24 * 60 * 60 * 1000;
      list = list?.filter((a) => new Date(a.created_at).getTime() >= cutoff);
    }
    return list;
  }, [allAnimals, districtName, period]);

  const { count: shownCount, hasMore, sentinelRef } = useIncrementalCount(
    animals?.length ?? 0,
    CARD_BATCH,
    [page.path, type, status, period, search].join('|'),
  );

  // An empty district page is thin content: keep it out of search results until it has listings.
  const emptyDistrictPage =
    !!page.district && !isLoading && animals?.length === 0 &&
    status === 'waiting' && type === 'all' && period === 'any' && !search;
  const meta: PageMeta = pageMeta(page.path, i18n?.language);
  /** District name in the page language (Sinhala / Tamil pages are indexed separately) */
  const districtLabel = page.district ? localDistrictName(page.district.slug, i18n?.language) ?? page.district.name : undefined;
  usePageMeta(emptyDistrictPage ? { ...meta, noindex: true } : meta);

  const lost = postType === 'lost';
  const tone = lost ? 'red' : 'green';
  const homePath = lost ? '/lost-pets' : '/animals';

  // Picking a district opens that district's listing page (they are real, indexable URLs).
  const onLocationChange = (slug: string) =>
    navigate(slug === 'all' ? homePath : `${lost ? '/lost-pets' : '/adopt'}/${slug}`);

  const hasFilters = type !== 'all' || status !== 'waiting' || period !== 'any' || !!search || !!draft || !!page.district;
  const resetFilters = () => {
    setTypeState('all');
    setStatus('waiting');
    setPeriod('any');
    setSearch('');
    setDraft('');
    if (page.path !== homePath) navigate(homePath);
  };

  const statusOptions = lost ? [
    { value: 'waiting', label: t('browse.stillMissing') },
    { value: 'adopted', label: t('browse.foundReunited') },
    { value: 'all', label: t('browse.allStatus') },
  ] : [
    { value: 'waiting', label: t('home.recent.available') },
    { value: 'adopted', label: t('browse.adopted') },
    { value: 'all', label: t('browse.allStatus') },
  ];

  return (
    <div className="px-4 md:px-0 md:container py-6 md:py-10">
      {/* Header */}
      <div className="mb-5">
        <h1 className="text-2xl md:text-3xl font-heading font-bold">
          {postType === 'lost'
            ? (status === 'adopted'
                ? t('browse.reunitedTitle')
                : page.district ? t('browse.lostDistrictTitle', { district: districtLabel }) : t('browse.lostTitle'))
            : status === 'adopted'
              ? t('browse.adoptedTitle')
              : page.district
                ? t('browse.districtTitle', { district: districtLabel })
                : page.species === 'dog'
                  ? t('browse.dogsTitle')
                  : page.species === 'cat'
                    ? t('browse.catsTitle')
                    : t('browse.allTitle')}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {postType === 'lost'
            ? (status === 'adopted'
                ? t('browse.reunitedSubtitle')
                : page.district ? t('browse.lostDistrictSubtitle', { district: districtLabel }) : t('browse.lostSubtitle'))
            : status === 'adopted'
              ? t('browse.adoptedSubtitle')
              : page.district
                ? t('browse.districtSubtitle', { district: districtLabel })
                : page.species === 'dog'
                  ? t('browse.dogsSubtitle')
                  : page.species === 'cat'
                    ? t('browse.catsSubtitle')
                    : t('browse.subtitle')}
        </p>
      </div>

      {/* Tabs: Available Pets (green) / Lost & Found (red) */}
      <div className="flex gap-2 border-b border-border/60 mb-5">
        <TabLink
          to={page.district ? `/adopt/${page.district.slug}` : '/animals'}
          active={!lost}
          tone="green"
          icon={Search}
          label={t('browse.tabAvailable')}
          shortLabel={t('browse.tabAvailableShort')}
        />
        <TabLink
          to={page.district ? `/lost-pets/${page.district.slug}` : '/lost-pets'}
          active={lost}
          tone="red"
          icon={Heart}
          label={t('browse.tabLostFound')}
          shortLabel={t('browse.tabLostFoundShort')}
        />
      </div>

      {/* Search: runs on the Search button, Enter, or picking a suggested town */}
      <form
        role="search"
        onSubmit={(e) => { e.preventDefault(); setSearch(draft.trim()); }}
        className="flex gap-2 sm:gap-3"
      >
        <div className="flex-1 min-w-0">
          <CityAutocomplete
            value={draft}
            onChange={(v) => { setDraft(v); if (!v) setSearch(''); }}
            onSelectCity={(city) => { setDraft(city); setSearch(city); }}
            placeholder={t('browse.searchPlaceholder')}
            icon="search"
            inputClassName={`w-full h-12 sm:h-14 pl-10 pr-9 rounded-full border border-border/70 bg-white dark:bg-card text-sm sm:text-[15px] text-foreground placeholder:text-muted-foreground shadow-[0_4px_16px_-10px_rgba(15,35,30,0.25)] outline-none focus:ring-2 ${lost ? 'focus:ring-[#991b1b]/20' : 'focus:ring-[#0f5a2c]/20'}`}
          />
        </div>
        <button
          type="submit"
          aria-label={t('browse.searchButton')}
          className={`inline-flex h-12 sm:h-14 shrink-0 items-center justify-center gap-2 rounded-full px-4 sm:px-7 text-sm sm:text-base font-bold text-white transition-colors ${lost ? 'bg-[#991b1b] hover:bg-[#7f1d1d]' : 'bg-[#0f5a2c] hover:bg-[#0b4a23]'}`}
        >
          <Search className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">{t('browse.searchButton')}</span>
        </button>
      </form>

      {/* Filters */}
      <div className="mt-3 sm:mt-4 mb-6 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto]">
        <FilterDropdown
          icon={PawPrint}
          label={t('browse.petType')}
          value={type}
          tone={tone}
          onChange={onTypeChange}
          options={[
            { value: 'all', label: t('browse.allPets') },
            { value: 'dog', label: t('browse.dogs') },
            { value: 'cat', label: t('browse.cats') },
          ]}
        />
        <FilterDropdown
          icon={Tag}
          label={t('browse.status')}
          value={status}
          tone={tone}
          onChange={setStatus}
          options={statusOptions}
        />
        <FilterDropdown
          icon={MapPin}
          label={t('browse.location')}
          value={page.district?.slug ?? 'all'}
          tone={tone}
          onChange={onLocationChange}
          options={[{ value: 'all', label: t('browse.allLocations') }, ...DISTRICTS.map(d => ({ value: d.slug, label: localDistrictName(d.slug, i18n?.language) ?? d.name }))]}
        />
        <FilterDropdown
          icon={Calendar}
          label={t('browse.timePeriod')}
          value={period}
          tone={tone}
          onChange={setPeriod}
          options={[
            { value: 'any', label: t('browse.anyTime') },
            { value: '7', label: t('browse.last7') },
            { value: '30', label: t('browse.last30') },
            { value: '90', label: t('browse.last90') },
          ]}
        />
        <button
          type="button"
          onClick={resetFilters}
          disabled={!hasFilters}
          aria-label={t('browse.resetFilters')}
          title={t('browse.resetFilters')}
          className={`col-span-2 lg:col-span-1 inline-flex h-11 lg:h-auto items-center justify-center gap-2 rounded-full border-2 px-5 lg:px-4 xl:px-5 text-sm font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${lost ? 'border-[#991b1b] text-[#991b1b] hover:bg-[#991b1b]/5' : 'border-[#0f5a2c] text-[#0f5a2c] hover:bg-[#0f5a2c]/5'} dark:border-border dark:text-foreground`}
        >
          <Reset className="h-3.5 w-3.5" aria-hidden="true" />
          {/* 1024-1279px: icon only, so the four dropdowns keep their room */}
          <span className="lg:hidden xl:inline">{t('browse.resetFilters')}</span>
        </button>
      </div>

      {/* Results count */}
      {!isLoading && animals && (
        <div className="browse-results-bar">
          {/* h2 so the card titles (h3) follow a valid heading order; same look as before */}
          <h2 className="text-xs font-normal tracking-normal text-muted-foreground">
            {t('browse.found', { count: animals.length })}
          </h2>
        </div>
      )}

      {/* Results grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 md:gap-4 lg:gap-3 xl:gap-4">
          {[...Array(10)].map((_, i) => (
            <div key={i} className="aspect-[3/5] bg-muted animate-pulse rounded-[20px]" />
          ))}
        </div>
      ) : animals && animals.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 md:gap-4 lg:gap-3 xl:gap-4 contain-layout">
          {animals.slice(0, shownCount).map((animal, i) => (
            <div key={animal.id} className="motion-safe:animate-page-in h-full">
              {/* First row: the LCP photo is one of these, so don't lazy-load it */}
              <AnimalCard animal={animal} priority={i < 2 ? 'high' : i < 5} />
            </div>
          ))}
          {hasMore && <div ref={sentinelRef} className="col-span-full h-px" aria-hidden="true" />}
        </div>
      ) : (
        <EmptyState
          message={postType === 'lost'
            ? (status === 'adopted' ? t('browse.noReunitedYet') : t('browse.noLostPets'))
            : (status === 'adopted' ? t('browse.noAdoptedYet') : undefined)}
        />
      )}

      <ExploreLinks page={page} />
    </div>
  );
}

function TabLink({ to, active, tone, icon: Icon, label, shortLabel }: { to: string; active: boolean; tone: 'green' | 'red'; icon: React.ComponentType<{ className?: string }>; label: string; shortLabel: string }) {
  const activeClass = tone === 'red' ? 'bg-rose-50 text-[#991b1b] dark:bg-rose-500/10 dark:text-red-400' : 'bg-[#e6f4ea] text-[#0f5a2c] dark:bg-emerald-500/10 dark:text-emerald-400';
  const barClass = tone === 'red' ? 'bg-[#991b1b]' : 'bg-[#0f5a2c]';
  return (
    <Link
      to={to}
      aria-current={active ? 'page' : undefined}
      className={`relative flex-1 sm:flex-none min-w-0 inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-t-2xl px-2 sm:px-5 h-11 text-[13px] sm:text-sm font-bold transition-colors ${active ? activeClass : 'bg-muted/60 text-muted-foreground hover:text-foreground'}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span className="truncate sm:hidden">{shortLabel}</span>
      <span className="truncate hidden sm:inline">{label}</span>
      {active && (
        <span className={`absolute -bottom-px inset-x-3 h-1 rounded-full ${barClass}`} />
      )}
    </Link>
  );
}
