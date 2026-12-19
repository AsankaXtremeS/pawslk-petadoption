import { Link as RouterLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FaArrowRight as ArrowRight, FaBookOpen as Book } from 'react-icons/fa';
import { usePageMeta } from '@/hooks/usePageMeta';
import { PAGE_META } from '@/lib/seo';
import { STATIC_ARTICLES, staticArticleText } from '@/content/articles';
import { usePublishedArticles } from '@/hooks/useArticles';
import { articleLangs, articlePath, articleText, articleThumbUrl, readingMinutes, type ArticleLang } from '@/lib/articleCore.js';
import { baseLang } from '@/lib/langPath';

interface Card {
  key: string;
  path: string;
  lang: ArticleLang;
  title: string;
  description: string;
  thumb?: string;
  date?: string;
  minutes?: number;
}

/**
 * One article in the list. `featured`: the large "Latest" card, photo beside
 * the text from 768px. The whole card is a link (plain router link: the path
 * already carries the article's language).
 */
function ArticleCard({ card, featured = false }: { card: Card; featured?: boolean }) {
  const { t } = useTranslation();
  const thumbClass = featured ? 'w-full aspect-[640/336] md:aspect-auto md:h-full md:min-h-[18rem]' : 'w-full aspect-[640/336]';
  const date = card.date
    ? new Date(card.date).toLocaleDateString(card.lang === 'en' ? 'en-GB' : `${card.lang}-LK`, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
    : null;

  return (
    <RouterLink
      to={card.path}
      lang={card.lang}
      className={`group overflow-hidden bg-white dark:bg-card border border-black/[0.04] shadow-sm hover:shadow-md hover:border-primary/30 transition-all ${
        featured ? 'grid md:grid-cols-2 rounded-3xl' : 'h-full flex flex-col rounded-2xl'
      }`}
    >
      {card.thumb ? (
        <img src={card.thumb} alt="" width="640" height="336" loading="lazy" decoding="async" className={`${thumbClass} object-cover bg-muted`} />
      ) : (
        <span className={`${thumbClass} flex items-center justify-center bg-gradient-to-br from-teal-50 to-teal-100/70 dark:from-muted dark:to-muted text-teal-700`} aria-hidden="true">
          <Book className="h-9 w-9 opacity-60" />
        </span>
      )}
      <span className={featured ? 'flex flex-col justify-center gap-3 p-6 md:p-10' : 'flex flex-1 flex-col gap-2.5 p-5'}>
        {featured && <span className="text-xs font-bold uppercase tracking-widest text-teal-700">{t('articles.latest')}</span>}
        {(date || card.minutes) && (
          <span className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
            {date && <time dateTime={card.date}>{date}</time>}
            {date && card.minutes ? <span aria-hidden="true">·</span> : null}
            {card.minutes ? <span>{t('articles.minRead', { count: card.minutes })}</span> : null}
          </span>
        )}
        <h2
          className={`font-heading font-bold text-foreground group-hover:text-teal-700 transition-colors ${
            featured ? 'text-2xl md:text-3xl leading-tight' : 'text-lg leading-snug'
          }`}
        >
          {card.title}
        </h2>
        <span className={`text-muted-foreground leading-relaxed line-clamp-3 ${featured ? 'text-[15px]' : 'text-sm flex-1'}`}>{card.description}</span>
        <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-teal-700">
          {t('articles.read')}
          <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
        </span>
      </span>
    </RouterLink>
  );
}

/**
 * /articles: the article index, blog style. The newest article is featured,
 * the rest are cards in a grid. Articles written at /admin/articles come first
 * (newest first), then the built-in ones.
 */
export default function Articles() {
  usePageMeta(PAGE_META['/articles']);
  const { t, i18n } = useTranslation();
  const englishOnly = (i18n?.language || 'en').split('-')[0] !== 'en';
  const lang = baseLang(i18n?.language);
  const { data: articles = [] } = usePublishedArticles();

  const cards: Card[] = [
    ...articles.map((a) => {
      const shown = articleLangs(a).includes(lang) ? lang : 'en';
      const { title, description } = articleText(a, shown);
      return {
        key: a.id,
        path: articlePath(a.slug, shown),
        lang: shown,
        title: title ?? '',
        description: description ?? '',
        thumb: articleThumbUrl(a.cover_url),
        date: a.published_at || a.updated_at,
      };
    }),
    ...STATIC_ARTICLES.map((s) => ({
      key: s.slug,
      path: `/articles/${s.slug}`,
      lang: 'en' as const,
      title: s.title,
      description: s.description,
      date: `${s.updated}T00:00:00Z`,
      minutes: readingMinutes(staticArticleText(s)),
    })),
  ];
  const [featured, ...rest] = cards;

  return (
    <div className="pt-6 md:pt-2 pb-16 px-3 sm:px-4">
      <div className="container max-w-6xl mx-auto">
        <header className="space-y-3 mb-8 md:mb-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-teal-700 text-xs font-bold uppercase tracking-widest">
            <Book className="h-3 w-3" aria-hidden="true" />
            PawConnect
          </div>
          <h1 className="text-3xl md:text-4xl font-heading font-bold text-foreground">{t('articles.title')}</h1>
          <p className="text-base text-muted-foreground">{t('articles.subtitle')}</p>
          {englishOnly && <p className="text-xs text-muted-foreground">{t('articles.englishOnly')}</p>}
        </header>

        {featured && (
          <div className="mb-8 md:mb-10">
            <ArticleCard card={featured} featured />
          </div>
        )}

        {rest.length > 0 && (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((card) => (
              <li key={card.key}>
                <ArticleCard card={card} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
