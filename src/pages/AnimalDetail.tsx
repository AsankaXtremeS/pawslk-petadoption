import { useParams } from 'react-router-dom';
import { Link, useNavigate } from '@/components/LocalizedLink';
import { useAnimal, useMarkAdopted, useDeleteAnimal, useRelatedAnimals } from '@/hooks/useAnimals';
import { useUser } from '@/contexts/UserContext';
import { Button } from '@/components/ui/button';
import {
  FaCalendarAlt as Calendar,
  FaCat as Cat,
  FaCheckCircle as CheckCircle2,
  FaChevronRight as ChevronRight,
  FaDog as Dog,
  FaEdit as Edit,
  FaExclamationCircle as Alert,
  FaHome as HomeIcon,
  FaMapMarkerAlt as MapPin,
  FaMars as Mars,
  FaPaw as Paw,
  FaPhoneAlt as PhoneIcon,
  FaRegCheckCircle as CircleCheck,
  FaSearch as Search,
  FaUser as User,
  FaVenus as Venus,
  FaWhatsapp as WhatsApp,
} from 'react-icons/fa';
import { toast } from 'sonner';
import confetti from 'canvas-confetti';
import { useState, type ComponentType, type ReactNode } from 'react';
import { parsePhotoUrls } from '@/utils/photoUrls';
import { useTranslation } from 'react-i18next';
import { friendlyError } from '@/utils/errors';
import { formatPhone, getDateLocale, whatsappUrl } from '@/lib/utils';
import PhotoGallery from '@/components/animal-detail/PhotoGallery';
import RelatedPets from '@/components/animal-detail/RelatedPets';
import DeletePostButton from '@/components/animal-detail/DeletePostButton';
import CommentsSection from '@/components/animal-detail/CommentsSection';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { usePageMeta } from '@/hooks/usePageMeta';
import { animalCategory, getAnimalMeta } from '@/lib/seo';
import { useDistrictOf } from '@/hooks/useDistrictOf';

// Same colours as the pet cards: green for adoption posts, dark red for lost posts.
const GREEN = 'bg-[#0f5a2c] hover:bg-[#0b4a23] text-white';
const LOST = 'bg-[#991b1b] hover:bg-[#7f1d1d] text-white';
const GREEN_OUTLINE = 'border-[#0f5a2c] text-[#0f5a2c] hover:bg-[#0f5a2c]/5 dark:border-emerald-500 dark:text-emerald-400';
const LOST_OUTLINE = 'border-[#991b1b] text-[#991b1b] hover:bg-[#991b1b]/5 dark:border-red-400 dark:text-red-400';

export default function AnimalDetail() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { data: animal, isLoading } = useAnimal(id!);
  const { data: related, isLoading: relatedLoading } = useRelatedAnimals(animal);
  const district = useDistrictOf(animal?.location_name);
  const markAdopted = useMarkAdopted();
  const deleteAnimal = useDeleteAnimal();
  const { user } = useUser();
  const [justAdopted, setJustAdopted] = useState(false);

  // Check if the current user is the post owner
  const isOwner = user && animal && animal.user_id === user.id;

  // Parse multiple photo URLs
  const photoUrls = animal ? parsePhotoUrls(animal.photo_url) : [];

  usePageMeta(isLoading ? null : getAnimalMeta(animal, id!));

  const handleAdopt = async (targetAdopted: boolean = true) => {
    if (!user) {
      toast.error(t('detail.loginRequired'));
      return;
    }
    try {
      await markAdopted.mutateAsync({
        id: id!,
        userId: user.id,
        userToken: user.userToken,
        isAdopted: targetAdopted
      });

      if (targetAdopted) {
        setJustAdopted(true);
        toast.success(animal?.post_type === 'lost' ? t('detail.reunitedSuccess') : t('detail.adoptedSuccess'));
        confetti({
          particleCount: 150,
          spread: 80,
          origin: { y: 0.6 },
          colors: ['#a855f7', '#f97316', '#4ade80', '#3b82f6'],
        });
      } else {
        setJustAdopted(false);
        toast.success(animal?.post_type === 'lost' ? t('detail.reunitedUndoSuccess') : t('detail.undoSuccess'));
      }
    } catch (err) {
      toast.error(friendlyError(err, t('detail.genericError')));
    }
  };

  const handleDeletePost = async () => {
    if (!user || !animal) return;

    const deletePromise = deleteAnimal.mutateAsync({
      id: animal.id,
      userToken: user.userToken
    });

    toast.promise(deletePromise, {
      loading: t('profile.actions.deleting'),
      success: () => {
        navigate('/animals', { replace: true });
        return t('profile.success.listingDeleted');
      },
      error: (err) => friendlyError(err, t('detail.genericError'))
    });
  };

  const getLocalDate = (date: string) => {
    return new Date(date).toLocaleDateString(getDateLocale(i18n.language), { month: 'long', day: 'numeric', year: 'numeric' });
  };

  if (isLoading) {
    return (
      <div className="px-4 md:px-0 md:container pt-4 pb-16">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="grid gap-5 md:grid-cols-2">
            <div className="aspect-square bg-muted animate-pulse rounded-3xl" />
            <div className="space-y-3">
              <div className="h-9 bg-muted animate-pulse rounded-lg w-3/4" />
              <div className="h-8 bg-muted animate-pulse rounded-full w-1/2" />
              <div className="h-8 bg-muted animate-pulse rounded-full w-2/5" />
              <div className="h-24 bg-muted animate-pulse rounded-xl" />
            </div>
          </div>
          <div className="hidden lg:block h-[480px] bg-muted animate-pulse rounded-3xl" />
        </div>
      </div>
    );
  }

  if (!animal) {
    return (
      <div className="px-4 py-20 text-center">
        <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
          <Search className="h-7 w-7 text-muted-foreground" />
        </div>
        <h1 className="font-heading text-xl font-bold">{t('detail.notFound')}</h1>
        <p className="text-sm text-muted-foreground mt-2">{t('detail.notFoundDesc')}</p>
      </div>
    );
  }

  const isAdopted = animal.is_adopted || justAdopted;
  const TypeIcon = animal.type === 'dog' ? Dog : Cat;
  const isLost = animal.post_type === 'lost';
  const animalTitle = t((isLost ? 'common.lostTitle.' : 'common.animalTitle.') + animal.type, { location: animal.location_name });
  // The location links to its district's listing page (internal links help those pages rank)
  const locationText = district ? (
    <Link to={`${isLost ? '/lost-pets' : '/adopt'}/${district.slug}`} className="hover:underline" title={`${isLost ? 'Lost pets' : 'Pets for adoption'} in ${district.name}`}>
      {animal.location_name}
    </Link>
  ) : animal.location_name;
  const category = animalCategory(animal);
  const categoryLabel = isLost ? t('browse.lostTab') : animal.type === 'cat' ? t('browse.catsCrumb') : t('browse.dogsCrumb');
  const phone = formatPhone(animal.contact_number);
  const showContact = !!phone && !isAdopted && !isOwner;
  const whatsapp = showContact ? whatsappUrl(phone, t('detail.whatsappMessage', { title: animalTitle, url: window.location.href })) : null;
  const postedDate = getLocalDate(animal.created_at);

  const statusLabel = isAdopted
    ? (isLost ? t('browse.reunited') : t('browse.adopted'))
    : (isLost ? t('browse.lost') : t('home.recent.available'));

  const statusBadge = (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs sm:text-[13px] font-bold shadow-sm ${
      isAdopted ? 'bg-success text-success-foreground'
        : isLost ? 'bg-rose-100 text-rose-700'
          : 'bg-[#dcf3df] text-[#0f5a2c]'
    }`}>
      {isAdopted
        ? <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        : <span className={`h-2 w-2 rounded-full ${isLost ? 'bg-rose-600' : 'bg-[#0f5a2c]'}`} aria-hidden="true" />}
      {statusLabel}
    </span>
  );

  const ownerBadge = isOwner ? (
    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-primary text-primary-foreground shadow-md">
      {t('detail.yourPost')}
    </span>
  ) : undefined;


  return (
    <div className="px-4 md:px-0 md:container pt-4 md:pt-0 pb-16">
      {/* Breadcrumb — mirrors the BreadcrumbList structured data */}
      <nav aria-label={t('detail.breadcrumb')}>
        <ol className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground font-medium min-w-0">
          <li className="shrink-0">
            <Link to="/" className="inline-flex items-center gap-1.5 hover:text-primary transition-colors">
              <HomeIcon className="h-3 w-3" aria-hidden="true" />
              {t('nav.home')}
            </Link>
          </li>
          <li aria-hidden="true"><ChevronRight className="h-2.5 w-2.5" /></li>
          <li className="shrink-0"><Link to={category.path} className="hover:text-primary transition-colors">{categoryLabel}</Link></li>
          <li aria-hidden="true"><ChevronRight className="h-2.5 w-2.5" /></li>
          <li aria-current="page" className="truncate text-foreground/80">{animalTitle}</li>
        </ol>
      </nav>

      <div className="mt-4 grid gap-6 lg:gap-8 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px]">
        {/* ── Main column ── */}
        {/* No JS fade-in: the main photo is the LCP element and must paint as soon as it loads */}
        <div className="min-w-0">
          <div className="grid gap-5 md:gap-6 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
            {/* Gallery + main actions. On phones these wrappers use display: contents so the
                pieces can be re-ordered (order-*) into: photo, title, facts, about, poster,
                actions, safety note. */}
            <div className="contents md:block md:min-w-0 md:space-y-4">
              <div className="order-1 min-w-0">
                <PhotoGallery
                  key={animal.id}
                  photoUrls={photoUrls}
                  alt={animalTitle}
                  fallbackIcon={TypeIcon}
                  topLeft={<div className="flex flex-wrap gap-1.5">{statusBadge}{ownerBadge}</div>}
                />
              </div>

              {showContact && (
                <div className={`order-6 grid gap-3 ${whatsapp ? 'grid-cols-2 md:grid-cols-[1fr_1.4fr]' : 'grid-cols-1'}`}>
                  <a
                    href={`tel:${phone}`}
                    className={`inline-flex h-11 md:h-12 items-center justify-center gap-2 rounded-[12px] md:rounded-full border-2 text-[15px] font-bold transition-colors ${isLost ? LOST_OUTLINE : GREEN_OUTLINE}`}
                  >
                    <PhoneIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('common.call')}
                  </a>
                  {whatsapp && (
                    <a
                      href={whatsapp}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex h-11 md:h-12 items-center justify-center gap-2 rounded-[12px] md:rounded-full text-[15px] font-bold transition-colors ${isLost ? LOST : GREEN}`}
                    >
                      <WhatsApp className="h-4 w-4" aria-hidden="true" />
                      {t('detail.whatsapp')}
                    </a>
                  )}
                </div>
              )}

              {/* Owner actions: Edit + Mark Adopted + Delete */}
              {isOwner && !isAdopted && (
                <div className="order-6 grid gap-2.5 sm:grid-cols-2">
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button className={`h-11 rounded-full font-bold sm:col-span-2 ${GREEN}`}>
                        <CheckCircle2 className="h-4 w-4 mr-2" />
                        {isLost ? t('detail.markAsReunited') : t('detail.markAsAdopted')}
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent className="rounded-3xl w-[calc(100%-2rem)]">
                      <AlertDialogHeader>
                        <AlertDialogTitle className="font-heading inline-flex items-center gap-2 text-foreground font-bold">
                          <CircleCheck className="h-5 w-5 text-success" />
                          {isLost ? t('detail.confirmReunited') : t('detail.confirmAdoption')}
                        </AlertDialogTitle>
                        <AlertDialogDescription className="text-muted-foreground">
                          {isLost ? t('detail.confirmReunitedDesc') : t('detail.confirmDesc')}
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter className="gap-2 sm:gap-0">
                        <AlertDialogCancel className="rounded-2xl">{t('profile.actions.cancel')}</AlertDialogCancel>
                        <AlertDialogAction onClick={() => handleAdopt(true)} disabled={markAdopted.isPending} className="rounded-2xl bg-success hover:bg-success/90">
                          {markAdopted.isPending ? t('profile.actions.updating') : (isLost ? t('detail.yesMarkReunited') : t('detail.yesMark'))}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>

                  <Button
                    variant="outline"
                    className="h-11 rounded-full font-bold"
                    onClick={() => navigate(`/report?edit=${animal.id}`)}
                  >
                    <Edit className="h-4 w-4 mr-2" />
                    {t('common.edit')}
                  </Button>

                  <DeletePostButton
                    isPending={deleteAnimal.isPending}
                    onConfirm={handleDeletePost}
                    size="default"
                    className="h-11 w-full rounded-full font-bold"
                    iconClassName="h-4 w-4 mr-2"
                  />
                </div>
              )}

              {/* Adopted / reunited banner */}
              {isAdopted && (
                <div
                  className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95 order-6 bg-success/10 border border-success/20 rounded-3xl p-5 text-center"
                >
                  <p className="text-lg font-heading font-black text-success inline-flex items-center justify-center gap-2">
                    <CircleCheck className="h-5 w-5" />
                    {isLost ? t('detail.petReunited') : t('detail.animalAdopted')}
                  </p>
                  {animal.adopted_at && (
                    <p className="text-sm text-muted-foreground mt-1.5 font-medium">
                      {isLost
                        ? t('detail.reunitedOn', { date: getLocalDate(animal.adopted_at) })
                        : t('detail.adoptedOn', { date: getLocalDate(animal.adopted_at) })}
                    </p>
                  )}

                  {isOwner && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="outline" size="sm" className="mt-4 border-success/30 hover:bg-success/5 text-success rounded-2xl font-bold">
                          {isLost ? t('detail.undoReunited') : t('detail.undoAdoption')}
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent className="rounded-3xl w-[calc(100%-2rem)]">
                        <AlertDialogHeader>
                          <AlertDialogTitle className="font-heading text-foreground font-bold">
                            {isLost ? t('detail.confirmUndoReunitedTitle') : t('detail.confirmUndoTitle')}
                          </AlertDialogTitle>
                          <AlertDialogDescription className="text-muted-foreground">
                            {isLost ? t('detail.confirmUndoReunitedDesc') : t('detail.confirmUndoDesc')}
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter className="gap-2 sm:gap-0">
                          <AlertDialogCancel className="rounded-2xl">{t('profile.actions.cancel')}</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleAdopt(false)} disabled={markAdopted.isPending} className="rounded-2xl bg-primary hover:bg-primary/90">
                            {markAdopted.isPending ? t('profile.actions.updating') : (isLost ? t('detail.yesUndoReunited') : t('detail.yesUndo'))}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}

                  {isOwner && (
                    <DeletePostButton
                      isPending={deleteAnimal.isPending}
                      onConfirm={handleDeletePost}
                      size="sm"
                      className="mt-2 w-full rounded-2xl font-bold"
                      iconClassName="h-3.5 w-3.5 mr-2"
                    />
                  )}
                </div>
              )}
            </div>

            {/* Title, key facts, about */}
            <div className="contents md:block md:min-w-0">
              <div className="order-2 min-w-0">
                <h1 className="font-heading text-[22px] sm:text-3xl xl:text-[34px] leading-tight font-extrabold text-[#13233f] dark:text-foreground tracking-tight">
                  {animalTitle}
                </h1>
                {/* Phones: one quiet line instead of the pills */}
                <p className="md:hidden mt-1.5 flex items-start gap-1.5 text-[13px] text-muted-foreground">
                  <MapPin className="h-3 w-3 mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{locationText} · {t('detail.postedOn', { date: postedDate })}</span>
                </p>
              </div>

              {/* Phones: fact tiles */}
              <dl className="order-3 md:hidden grid grid-cols-3 gap-2">
                <FactTile label={t('detail.tileAnimal')} value={t(`report.${animal.type}`)} />
                <FactTile label={t('detail.tileSex')} value={t(`report.${animal.gender}`)} />
                <FactTile
                  label={t('detail.tileStatus')}
                  value={statusLabel}
                  valueClass={isAdopted ? 'text-success' : isLost ? 'text-rose-600' : 'text-[#0f5a2c]'}
                />
              </dl>

              <ul className="hidden md:flex mt-4 flex-wrap gap-2">
                <FactChip Icon={MapPin}>{locationText}</FactChip>
                {showContact && (
                  <FactChip Icon={PhoneIcon}>
                    <a href={`tel:${phone}`} className="hover:underline">{phone}</a>
                  </FactChip>
                )}
                <FactChip Icon={TypeIcon}>{t(`report.${animal.type}`)}</FactChip>
                <FactChip Icon={animal.gender === 'male' ? Mars : Venus}>{t(`report.${animal.gender}`)}</FactChip>
                <FactChip Icon={Calendar}>{t('detail.postedOn', { date: postedDate })}</FactChip>
                {animal.reporter_name && (
                  <FactChip Icon={User}>{t('detail.postedBy', { name: animal.reporter_name.split(' ')[0] })}</FactChip>
                )}
              </ul>

              {animal.description && (
                <div className="order-4 md:mt-5 md:pt-5 md:border-t md:border-border/60">
                  <h2 className="flex items-center gap-2 font-heading text-base font-bold text-[#13233f] md:text-[#0f5a2c] dark:text-emerald-400">
                    <Paw className="hidden md:inline h-4 w-4" aria-hidden="true" />
                    {t(animal.gender === 'female' ? 'detail.aboutHer' : 'detail.aboutHim')}
                  </h2>
                  <p className="mt-2 text-[15px] leading-relaxed text-[#3b4556] dark:text-muted-foreground whitespace-pre-wrap break-words">
                    {animal.description}
                  </p>
                </div>
              )}

              {/* Phones: who posted it (desktop shows this as a pill) */}
              {animal.reporter_name && (
                <div className="order-5 md:hidden flex items-center gap-3 rounded-2xl border border-border/70 bg-white dark:bg-card p-3">
                  <span className="w-10 h-10 rounded-full bg-[#dcf3df] text-[#0f5a2c] flex items-center justify-center font-bold shrink-0">
                    {animal.reporter_name.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#13233f] dark:text-foreground truncate">
                      {t('detail.postedBy', { name: animal.reporter_name.split(' ')[0] })}
                    </p>
                    <p className="text-xs text-muted-foreground">{t('detail.postedOn', { date: postedDate })}</p>
                  </div>
                </div>
              )}

              {/* Safety note for people contacting the poster */}
              {!isOwner && !isAdopted && (
                <div className="order-7 md:mt-5 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 dark:bg-amber-500/10 dark:border-amber-500/30 p-3.5 text-[13px] leading-relaxed text-amber-900 dark:text-amber-200">
                  <Alert className="h-4 w-4 mt-0.5 shrink-0 text-amber-600" aria-hidden="true" />
                  <p>
                    <strong>{t(isLost ? 'detail.lostSafetyTitle' : 'detail.safetyTitle')}</strong>{' '}
                    {t(isLost ? 'detail.lostSafetyText' : 'detail.safetyText')}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* ── Comments ── */}
          <div className="mt-8 pt-6 border-t border-border/60">
            <CommentsSection animalId={animal.id} commentCount={animal.comment_count || 0} />
          </div>
        </div>

        {/* ── Sidebar: related pets + banner ── */}
        {/* Stretches to the main column so its bottom edge lines up with the comments box */}
        <aside className="min-w-0 lg:flex lg:flex-col">
          <RelatedPets key={animal.id} pets={related ?? []} isLoading={relatedLoading} />

        </aside>
      </div>
    </div>
  );
}

function FactTile({ label, value, valueClass = 'text-[#13233f] dark:text-foreground' }: { label: string; value: string; valueClass?: string }) {
  return (
    <div className="rounded-xl border border-border/70 bg-white dark:bg-card px-2.5 py-2 min-w-0">
      <dt className="text-[11px] text-muted-foreground truncate">{label}</dt>
      <dd className={`text-sm font-bold truncate ${valueClass}`}>{value}</dd>
    </div>
  );
}

function FactChip({ Icon, children }: { Icon: ComponentType<{ className?: string }>; children: ReactNode }) {
  return (
    <li className="inline-flex items-center gap-2.5 rounded-full bg-[#f1f8f3] dark:bg-muted/30 px-3.5 py-2 text-sm font-semibold text-[#13233f] dark:text-foreground max-w-full">
      <Icon className="h-3.5 w-3.5 text-[#0f5a2c] dark:text-emerald-400 shrink-0" aria-hidden="true" />
      <span className="truncate">{children}</span>
    </li>
  );
}
