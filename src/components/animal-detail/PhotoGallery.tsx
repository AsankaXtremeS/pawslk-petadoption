import { useState, type ComponentType, type ReactNode } from 'react';
import { FaCamera as Camera, FaChevronLeft as ChevronLeft, FaChevronRight as ChevronRight } from 'react-icons/fa';
import { useTranslation } from 'react-i18next';
import { getThumbnailUrl } from '@/utils/cloudinary';

interface PhotoGalleryProps {
  photoUrls: string[];
  /** Base alt text; the photo number is appended */
  alt: string;
  fallbackIcon: ComponentType<{ className?: string }>;
  /** Badges drawn over the top of the main photo (status, "Your post", ...) */
  topLeft?: ReactNode;
  topRight?: ReactNode;
}

const MIN_SWIPE = 50;

/**
 * Main photo with a thumbnail strip: beside the photo from `sm` up, below it on phones.
 * Swipe (touch) or arrows to move between photos; tap a thumbnail to jump to it.
 */
export default function PhotoGallery({ photoUrls, alt, fallbackIcon: FallbackIcon, topLeft, topRight }: PhotoGalleryProps) {
  const { t } = useTranslation();
  const [current, setCurrent] = useState(0);
  // Fade only when the visitor changes photo; the first photo is the LCP element and must not wait on an animation.
  const [navigated, setNavigated] = useState(false);
  const show = (i: number) => {
    setNavigated(true);
    setCurrent(i);
  };
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const count = photoUrls.length;
  const hasThumbs = count > 1;

  const go = (delta: number) => show((current + delta + count) % count);

  const onTouchEnd = (endX: number) => {
    if (touchStart === null) return;
    const distance = touchStart - endX;
    if (distance > MIN_SWIPE) go(1);
    if (distance < -MIN_SWIPE) go(-1);
    setTouchStart(null);
  };

  const main = (
    <div
      className="relative aspect-[6/5] sm:aspect-square overflow-hidden rounded-[20px] md:rounded-3xl bg-muted"
      onTouchStart={e => setTouchStart(e.targetTouches[0].clientX)}
      onTouchEnd={e => onTouchEnd(e.changedTouches[0].clientX)}
    >
      {count === 0 ? (
        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-lavender to-peach">
          <FallbackIcon className="h-16 w-16 text-primary/30" />
        </div>
      ) : (
        <img
          key={current}
          // Same URL as the <link rel="preload"> that api/animal-page.js adds for the first photo
          src={getThumbnailUrl(photoUrls[current], 1000) ?? undefined}
          alt={`${alt} - ${t('detail.photo')} ${current + 1}`}
          fetchpriority={current === 0 ? 'high' : undefined}
          className={`absolute inset-0 w-full h-full object-cover ${navigated ? 'motion-safe:animate-in motion-safe:fade-in-0 duration-200' : ''}`}
        />
      )}

      {topLeft && <div className="absolute top-3 left-3 z-10">{topLeft}</div>}
      {topRight && <div className="absolute top-3 right-3 z-10">{topRight}</div>}

      {hasThumbs && (
        <>
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label={t('detail.prevPhoto')}
            className="hidden md:flex absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/30 backdrop-blur-md items-center justify-center text-white hover:bg-black/50 transition-colors z-10"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label={t('detail.nextPhoto')}
            className="hidden md:flex absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/30 backdrop-blur-md items-center justify-center text-white hover:bg-black/50 transition-colors z-10"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          {/* Phones: counter top-right + dots (no thumbnail strip) */}
          <span className="sm:hidden absolute top-3 right-3 z-10 px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-sm text-white text-xs font-bold">
            {current + 1} / {count}
          </span>
          {/* Each dot sits in a 24px tap target (WCAG 2.2 target size) */}
          <div className="sm:hidden absolute bottom-1.5 left-1/2 -translate-x-1/2 z-10 flex">
            {photoUrls.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => show(i)}
                aria-label={`${t('detail.photo')} ${i + 1}`}
                className="h-6 min-w-6 px-[3px] flex items-center justify-center"
              >
                <span className={`block h-1.5 rounded-full transition-all ${i === current ? 'w-4 bg-white' : 'w-1.5 bg-white/60'}`} />
              </button>
            ))}
          </div>
          <span className="hidden sm:inline-flex absolute bottom-3 left-3 z-10 items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/55 backdrop-blur-sm text-white text-xs font-bold">
            <Camera className="h-3 w-3" aria-hidden="true" />
            {current + 1} / {count}
          </span>
        </>
      )}
    </div>
  );

  if (!hasThumbs) return main;

  return (
    <div className="grid gap-2.5 sm:grid-cols-[minmax(0,1fr)_88px] lg:grid-cols-[minmax(0,1fr)_96px]">
      {main}
      <div className="hidden sm:grid sm:grid-cols-1 sm:content-start gap-2.5">
        {photoUrls.map((url, i) => (
          <button
            key={url + i}
            type="button"
            onClick={() => show(i)}
            aria-label={`${t('detail.photo')} ${i + 1}`}
            aria-current={i === current ? 'true' : undefined}
            className={`aspect-square overflow-hidden rounded-xl bg-muted transition-all ${i === current ? 'ring-2 ring-primary ring-offset-2 ring-offset-background' : 'opacity-80 hover:opacity-100'}`}
          >
            <img src={getThumbnailUrl(url, 200) ?? undefined} alt="" width="96" height="96" loading="lazy" decoding="async" className="w-full h-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}
