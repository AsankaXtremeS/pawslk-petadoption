import { useWaitingAnimals, useLostAnimals } from '@/hooks/useAnimals';
import HeroSection from '@/components/home/HeroSection';
import LostPetsCarousel from '@/components/home/LostPetsCarousel';
import RecentAnimals from '@/components/home/RecentAnimals';
import AboutFaqSection from '@/components/home/AboutFaqSection';
import { usePageMeta } from '@/hooks/usePageMeta';
import { PAGE_META } from '@/lib/seo';

export default function Index() {
  usePageMeta(PAGE_META['/']);
  const { data: animals, isLoading } = useWaitingAnimals();
  const { data: lostAnimals } = useLostAnimals();
  return (
    <div>
      {/* Top Dashboard Section */}
      {/* "Waiting" = adoption posts still open (the same list as below), so it matches the Adopt page; lost-pet alerts are counted separately. */}
      <HeroSection stats={animals ? { waiting: animals.length } : undefined} lostCount={lostAnimals?.length} />

      {/* Lost Pets Carousel - Thin, catchy alerts before stray listings */}
      {lostAnimals && lostAnimals.length > 0 && (
        <LostPetsCarousel animals={lostAnimals} />
      )}

      {/* Recent Animals (Waiting only). RecentAnimals decides how many to show per screen size. */}
      <RecentAnimals animals={animals || []} isLoading={isLoading} />

      <AboutFaqSection />
    </div>
  );
}
