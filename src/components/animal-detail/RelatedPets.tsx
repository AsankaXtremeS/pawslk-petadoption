import { useEffect, useState } from 'react';
import { Link } from '@/components/LocalizedLink';
import { useTranslation } from 'react-i18next';
import {
  FaArrowRight as ArrowRight,
  FaCat as Cat,
  FaChevronLeft as ChevronLeft,
  FaChevronRight as ChevronRight,
  FaDog as Dog,
  FaMapMarkerAlt as MapPin,
} from 'react-icons/fa';
import type { Animal } from '@/hooks/useAnimals';
import { getPrimaryPhotoUrl } from '@/utils/photoUrls';
import { getThumbnailUrl } from '@/utils/cloudinary';

export type RelatedPet = Pick<Animal, 'id' | 'type' | 'gender' | 'photo_url' | 'location_name' | 'post_type'>;

/** Phones/tablets: 4 cards per page, paged with arrows. */
export const RELATED_PAGE_SIZE = 4;
/** Desktop sidebar (lg+): 3 rows of 2, no arrows. */
export const RELATED_DESKTOP_COUNT = 6;
const DESKTOP_QUERY = '(min-width: 1024px)';

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(() => typeof window !== 'undefined' && window.matchMedia?.(DESKTOP_QUERY).matches === true);
  useEffect(() => {
    const mql = window.matchMedia?.(DESKTOP_QUERY);
    if (!mql) return;
    const onChange = () => setIsDesktop(mql.matches);
    onChange();
    mql.addEventListener?.('change', onChange);
    return () => mql.removeEventListener?.('change', onChange);
  }, []);
  return isDesktop;
}

interface RelatedPetsProps {
  pets: RelatedPet[];
  isLoading?: boolean;
}

export default function RelatedPets({ pets, isLoading }: RelatedPetsProps) {
  const { t } = useTranslation();
  const isDesktop = useIsDesktop();
  const [page, setPage] = useState(0);
  const pageCount = isDesktop ? 1 : Math.max(1, Math.ceil(pets.length / RELATED_PAGE_SIZE));
  const visible = isDesktop
    ? pets.slice(0, RELATED_DESKTOP_COUNT)
    : pets.slice(page * RELATED_PAGE_SIZE, (page + 1) * RELATED_PAGE_SIZE);

  return (
    <section aria-labelledby="related-pets-title" className="lg:flex-1 lg:flex lg:flex-col rounded-3xl border border-border/60 bg-white dark:bg-card p-4 sm:p-5 shadow-[0_8px_24px_-16px_rgba(15,35,30,0.2)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="related-pets-title" className="font-heading text-lg font-extrabold text-[#13233f] dark:text-foreground">
            {t('detail.relatedTitle')}
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">{t('detail.relatedSubtitle')}</p>
        </div>
        {pageCount > 1 && (
          <div className="flex gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setPage(p => (p - 1 + pageCount) % pageCount)}
              aria-label={t('detail.relatedPrev')}
              className="w-8 h-8 rounded-full bg-white dark:bg-muted border border-border shadow-sm flex items-center justify-center text-[#13233f] dark:text-foreground hover:bg-muted transition-colors"
            >
              <ChevronLeft className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => setPage(p => (p + 1) % pageCount)}
              aria-label={t('detail.relatedNext')}
              className="w-8 h-8 rounded-full bg-white dark:bg-muted border border-border shadow-sm flex items-center justify-center text-[#13233f] dark:text-foreground hover:bg-muted transition-colors"
            >
              <ChevronRight className="h-3 w-3" />
            </button>
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="mt-4 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-2 gap-3">
          {[...Array(isDesktop ? RELATED_DESKTOP_COUNT : RELATED_PAGE_SIZE)].map((_, i) => <div key={i} className="aspect-[4/5] rounded-2xl bg-muted animate-pulse" />)}
        </div>
      ) : pets.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">{t('detail.relatedEmpty')}</p>
      ) : (
        <ul className="mt-4 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-2 gap-3 lg:flex-1 lg:auto-rows-fr">
          {visible.map(pet => <RelatedPetCard key={pet.id} pet={pet} />)}
        </ul>
      )}
    </section>
  );
}

function RelatedPetCard({ pet }: { pet: RelatedPet }) {
  const { t } = useTranslation();
  const photo = getThumbnailUrl(getPrimaryPhotoUrl(pet.photo_url), 320);
  const path = `/animals/${pet.id}`;
  const isLost = pet.post_type === 'lost';
  const TypeIcon = pet.type === 'dog' ? Dog : Cat;

  return (
    <li className="min-w-0 lg:min-h-0">
      <article className="h-full flex flex-col rounded-2xl border border-border/60 bg-white dark:bg-card overflow-hidden">
        <Link to={path} tabIndex={-1} aria-hidden="true" className="group relative block aspect-[4/3] lg:aspect-auto lg:flex-1 lg:min-h-[96px] bg-muted overflow-hidden">
          {photo ? (
            <img src={photo} alt="" width="320" height="320" loading="lazy" decoding="async" className="w-full h-full lg:absolute lg:inset-0 object-cover group-hover:scale-105 transition-transform duration-500" />
          ) : (
            <div className="w-full h-full lg:absolute lg:inset-0 flex items-center justify-center bg-gradient-to-br from-lavender to-peach">
              <TypeIcon className="h-8 w-8 text-primary/40" />
            </div>
          )}
          <span className={`absolute top-2 left-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${isLost ? 'bg-rose-100 text-rose-700' : 'bg-[#dcf3df] text-[#0f5a2c]'}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${isLost ? 'bg-rose-600' : 'bg-[#0f5a2c]'}`} aria-hidden="true" />
            {isLost ? t('browse.lost') : t('home.recent.available')}
          </span>
        </Link>
        <div className="flex flex-1 lg:flex-none flex-col p-2.5">
          <h3 className="font-heading text-sm font-bold text-[#13233f] dark:text-foreground truncate">
            <Link to={path} className="hover:text-[#0f5a2c] dark:hover:text-emerald-400 transition-colors">
              {t(`report.${pet.gender}`)} {t(`report.${pet.type}`)}
            </Link>
          </h3>
          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground min-w-0">
            <MapPin className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{pet.location_name}</span>
          </p>
          <Link
            to={path}
            className={`mt-auto pt-2 inline-flex items-center justify-center gap-1 text-xs font-bold hover:underline ${isLost ? 'text-[#991b1b] dark:text-red-400' : 'text-[#0f5a2c] dark:text-emerald-400'}`}
          >
            {t('home.recent.viewDetails')}
            <ArrowRight className="h-2.5 w-2.5" aria-hidden="true" />
          </Link>
        </div>
      </article>
    </li>
  );
}
