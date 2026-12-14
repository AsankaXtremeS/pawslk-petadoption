import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FaArrowRight as ArrowRight } from 'react-icons/fa';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import AnimalCard from '@/components/AnimalCard';
import EmptyState from '@/components/EmptyState';
import type { Animal } from '@/hooks/useAnimals';

interface RecentAnimalsProps {
  /** Every waiting animal, newest first. */
  animals: Animal[];
  isLoading: boolean;
}

/** Tablets and laptops show two rows of 5. */
const DESKTOP_COUNT = 10;
/** Phones reveal this many more cards each time the user scrolls near the end. */
const PHONE_BATCH = 10;
const PHONE_QUERY = '(max-width: 767px)';

function useIsPhone() {
  const [isPhone, setIsPhone] = useState(() => typeof window !== 'undefined' && window.matchMedia?.(PHONE_QUERY).matches === true);
  useEffect(() => {
    const mql = window.matchMedia?.(PHONE_QUERY);
    if (!mql) return;
    const onChange = () => setIsPhone(mql.matches);
    onChange();
    mql.addEventListener?.('change', onChange);
    return () => mql.removeEventListener?.('change', onChange);
  }, []);
  return isPhone;
}

export default function RecentAnimals({ animals, isLoading }: RecentAnimalsProps) {
  const { t } = useTranslation();
  const isPhone = useIsPhone();
  const [phoneCount, setPhoneCount] = useState(PHONE_BATCH);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const visible = animals.slice(0, isPhone ? phoneCount : DESKTOP_COUNT);
  const hasMoreOnPhone = isPhone && phoneCount < animals.length;

  // Phones: keep loading the next batch as the user scrolls towards the end of the list.
  useEffect(() => {
    const el = sentinelRef.current;
    if (!hasMoreOnPhone || !el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(e => e.isIntersecting)) setPhoneCount(c => c + PHONE_BATCH);
      },
      { rootMargin: '600px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMoreOnPhone, phoneCount]);

  return (
    <section className="px-4 md:px-0 md:container pb-12 pt-6 md:pt-16">
      <div className="flex items-end justify-between mb-6">
        <div>
          <h2 className="text-2xl md:text-3xl font-heading font-bold">{t('home.recent.title')}</h2>
          <p className="text-sm text-muted-foreground mt-1">{t('home.recent.subtitle')}</p>
        </div>
        {animals.length > 0 && (
          <Link to="/animals" className="hidden sm:inline-flex">
            <Button variant="outline" size="sm" className="rounded-full px-5 font-bold border-primary/20 text-primary hover:bg-primary hover:text-white transition-all shadow-sm">
              {t('home.recent.viewAll')}
              <ArrowRight className="ml-2 h-3.5 w-3.5" />
            </Button>
          </Link>
        )}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 md:gap-4 lg:gap-3 xl:gap-4">
          {[...Array(10)].map((_, i) => (
            <div key={i} className={`aspect-[3/5] bg-muted animate-pulse rounded-[20px] ${i === 9 ? 'md:max-lg:hidden' : ''}`} />
          ))}
        </div>
      ) : animals.length > 0 ? (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 md:gap-4 lg:gap-3 xl:gap-4 contain-layout">
            {visible.map((animal, i) => (
              <motion.div
                key={animal.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                // Stagger within each batch only, so later batches don't wait seconds to appear
                transition={{ delay: (i % PHONE_BATCH) * 0.05, ease: "easeOut" }}
                // On 3-column tablets the 10th card would sit alone on its own row
                className={`transform-gpu will-change-[transform,opacity] h-full ${i === 9 ? 'md:max-lg:hidden' : ''}`}
              >
                <AnimalCard animal={animal} />
              </motion.div>
            ))}
          </div>

          {hasMoreOnPhone && <div ref={sentinelRef} className="h-px" aria-hidden="true" />}

          {/* "View all" at the end of the list, on every screen size */}
          <div className="text-center mt-6 md:mt-8">
            <Button asChild variant="hero-outline" size="lg" className="w-full sm:w-auto sm:px-10">
              <Link to="/animals">
                {t('home.recent.viewAll')}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </>
      ) : (
        <EmptyState message={t('home.recent.empty')} />
      )}
    </section>
  );
}
