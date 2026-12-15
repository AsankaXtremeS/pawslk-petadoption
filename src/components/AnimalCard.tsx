import { memo } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  FaArrowRight as ArrowRight,
  FaCat as Cat,
  FaCheckCircle as CheckCircle,
  FaDog as Dog,
  FaMapMarkerAlt as MapPin,
  FaPhoneAlt as PhoneIcon,
} from 'react-icons/fa';
import type { Animal } from '@/hooks/useAnimals';
import { getPrimaryPhotoUrl } from '@/utils/photoUrls';
import { getThumbnailSrcSet, getThumbnailUrl } from '@/utils/cloudinary';
import { formatPhone, getDateLocale } from '@/lib/utils';

/*
 * The pet card used by every listing (home page, Browse, Lost pets).
 * Sized for a dense grid: 2 per row on phones (~160px cards), 3 on tablets,
 * 5 on laptops (~190-245px). Phones get compact rounded-rectangle buttons with
 * short labels; wider cards get the pill buttons from the design.
 */
/** Card widths: ~50vw on phones, 1/3 on tablets, 1/5 on laptops (see the grids). */
const CARD_SIZES = '(max-width: 767px) 50vw, (max-width: 1023px) 33vw, 20vw';

interface AnimalCardProps {
  animal: Animal;
  /**
   * The card is in the first row of a listing page, so its photo is likely the
   * page's LCP element: load it eagerly. `'high'` also raises its fetch priority.
   */
  priority?: boolean | 'high';
}

function AnimalCard({ animal, priority = false }: AnimalCardProps) {
  const { t, i18n } = useTranslation();

  const detailPath = `/animals/${animal.id}`;
  const rawPhoto = getPrimaryPhotoUrl(animal.photo_url);
  const primaryPhoto = getThumbnailUrl(rawPhoto, 400);
  const photoSrcSet = getThumbnailSrcSet(rawPhoto, [280, 400, 560]);
  const isLost = animal.post_type === 'lost';
  const isClosed = animal.is_adopted; // adopted, or reunited for lost pets
  // No Call button once the pet has found its home / family
  const phone = isClosed ? null : formatPhone(animal.contact_number);

  const status = isClosed
    ? { label: t(isLost ? 'browse.reunited' : 'browse.adopted'), className: 'bg-success/15 text-success', closed: true }
    : isLost
      ? { label: t('browse.lost'), className: 'bg-rose-100 text-rose-700', dot: 'bg-rose-600' }
      : { label: t('home.recent.available'), className: 'bg-[#dcf3df] text-[#0f5a2c]', dot: 'bg-[#0f5a2c]' };
  const title = `${t(`report.${animal.gender}`)} ${t(`report.${animal.type}`)}`;

  return (
    <article className="h-full flex flex-col rounded-[16px] sm:rounded-[20px] bg-white dark:bg-card border border-black/[0.04] dark:border-border shadow-[0_8px_24px_-12px_rgba(15,35,30,0.18)] hover:shadow-[0_14px_32px_-12px_rgba(15,35,30,0.26)] transition-shadow duration-300 overflow-hidden">
      {/* Photo */}
      <Link to={detailPath} className="group block aspect-[15/14] rounded-[16px] sm:rounded-[20px] overflow-hidden bg-muted" tabIndex={-1} aria-hidden="true">
          {primaryPhoto ? (
            <img
              src={primaryPhoto}
              alt={t(`common.animalTitle.${animal.type}`, { location: animal.location_name })}
              srcSet={photoSrcSet}
              sizes={photoSrcSet ? CARD_SIZES : undefined}
              width="400"
              height="373"
              loading={priority ? 'eager' : 'lazy'}
              fetchpriority={priority === 'high' ? 'high' : undefined}
              decoding="async"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-lavender to-peach">
              {animal.type === 'dog'
                ? <Dog className="h-10 w-10 text-primary/40" />
                : <Cat className="h-10 w-10 text-primary/40" />}
            </div>
          )}
      </Link>

      {/* Info */}
      <div className="flex flex-1 flex-col p-2.5 sm:p-3 lg:p-2.5 xl:p-3.5">
        {/* Status badge + post date on one row */}
        <div className="flex items-center justify-between gap-2">
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 sm:px-2.5 text-[11px] sm:text-xs font-bold whitespace-nowrap ${status.className}`}>
          {status.closed
            ? <CheckCircle className="h-2.5 w-2.5 sm:h-3 sm:w-3" aria-hidden="true" />
            : <span className={`h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full ${status.dot}`} aria-hidden="true" />}
          {status.label}
        </span>
          <time dateTime={animal.created_at} className="text-[11px] sm:text-xs text-muted-foreground whitespace-nowrap">
            {new Date(animal.created_at).toLocaleDateString(getDateLocale(i18n.language), { month: 'short', day: 'numeric' })}
          </time>
        </div>

        <h3 className="mt-1.5 sm:mt-2 font-heading text-[15px] sm:text-lg leading-tight font-bold sm:font-extrabold text-[#13233f] dark:text-foreground truncate">
          <Link to={detailPath} className="hover:text-[#0f5a2c] dark:hover:text-emerald-400 transition-colors">
            {title}
          </Link>
        </h3>

        {/* Two lines are always reserved so the rows below line up across cards */}
        <div className="mt-1 min-h-[2.4rem] sm:min-h-[2.6rem]">
          {animal.description && (
            <p className="text-xs sm:text-[13px] leading-snug text-[#3b4556] dark:text-muted-foreground line-clamp-2 break-words">
              {animal.description}
            </p>
          )}
        </div>

        {/* The number isn't printed here: the Call button below dials it */}
        <div className="mt-2 flex items-center gap-1 min-w-0 text-[11px] sm:text-xs xl:text-[13px] text-[#13233f] dark:text-foreground">
          <MapPin className="h-2.5 w-2.5 xl:h-3 xl:w-3 shrink-0" aria-hidden="true" />
          <span className="truncate">{animal.location_name}</span>
        </div>

        <div className={`mt-auto pt-3 grid gap-1.5 sm:gap-2 ${phone ? 'grid-cols-2 sm:grid-cols-[1fr_1.15fr]' : 'grid-cols-1'}`}>
          {phone && (
            // If the label can't fit beside the icon it wraps onto a second line, which is clipped,
            // leaving a centred phone icon instead of a cut-off word (matters for Sinhala/Tamil).
            <a
              href={`tel:${phone}`}
              className={`flex h-9 min-w-0 flex-wrap content-start justify-center overflow-hidden rounded-[12px] sm:rounded-full border sm:border-2 px-0.5 sm:px-1.5 text-xs xl:text-[13px] font-semibold sm:font-bold transition-colors ${isLost ? 'border-[#991b1b] text-[#991b1b] hover:bg-[#991b1b]/5 dark:border-red-400 dark:text-red-400' : 'border-[#0f5a2c] text-[#0f5a2c] hover:bg-[#0f5a2c]/5 dark:border-emerald-500 dark:text-emerald-400'}`}
            >
              <span className="flex h-full items-center">
                <PhoneIcon className="h-2.5 w-2.5 sm:h-3 sm:w-3" aria-hidden="true" />
              </span>
              <span className="flex h-full items-center pl-1 sm:pl-1.5 whitespace-nowrap">{t('home.recent.call')}</span>
            </a>
          )}
          <Link
            to={detailPath}
            className={`inline-flex h-9 min-w-0 items-center justify-center gap-1 rounded-[12px] sm:rounded-full px-1.5 text-xs xl:text-[13px] font-semibold sm:font-bold text-white whitespace-nowrap transition-colors ${isLost && !isClosed ? 'bg-[#991b1b] hover:bg-[#7f1d1d]' : 'bg-[#0f5a2c] hover:bg-[#0b4a23]'}`}
          >
            <span className="truncate sm:hidden">{t('home.recent.details')}</span>
            <span className="truncate hidden sm:inline">{t('home.recent.viewDetails')}</span>
            <ArrowRight className="hidden sm:inline lg:hidden xl:inline h-3 w-3 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export default memo(AnimalCard);
