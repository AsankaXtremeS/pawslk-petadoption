import { Link as RouterLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FaArrowRight as ArrowRight, FaBookOpen as Book } from 'react-icons/fa';
import { usePublishedArticles } from '@/hooks/useArticles';
import { relatedArticles, type ArticleLang, type RelatedArticle } from '@/lib/articleCore.js';
import { STATIC_ARTICLES } from '@/content/articles';

const LIMIT = 3;

/**
 * "Related articles" at the end of an article: other published
 * articles (those in the page's language first), topped up with the built-in
 * English articles.
 */
export default function RelatedArticles({ currentSlug, lang, className = '' }: { currentSlug: string; lang: ArticleLang; className?: string }) {
  const { t } = useTranslation();
  const { data: articles = [] } = usePublishedArticles();

  const items: RelatedArticle[] = relatedArticles(articles, currentSlug, lang, LIMIT);
  for (const s of STATIC_ARTICLES) {
    if (items.length >= LIMIT) break;
    if (s.slug !== currentSlug) items.push({ key: s.slug, path: `/articles/${s.slug}`, lang: 'en', title: s.title, description: s.description });
  }
  if (items.length === 0) return null;

  return (
    <section className={className} aria-labelledby="related-articles">
      <div className="flex items-end justify-between gap-4 mb-5">
        <h2 id="related-articles" className="text-2xl font-heading font-bold text-foreground">{t('articles.related')}</h2>
        <RouterLink to="/articles" className="shrink-0 text-sm font-bold text-teal-700 hover:underline">
          {t('articles.all')}
        </RouterLink>
      </div>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <li key={item.key}>
            {/* Plain router link: the path already carries the article's language */}
            <RouterLink
              to={item.path}
              lang={item.lang}
              className="group h-full flex flex-col overflow-hidden bg-white dark:bg-card border border-black/[0.04] rounded-2xl shadow-sm hover:shadow-md hover:border-primary/30 transition-all"
            >
              {item.thumb ? (
                <img src={item.thumb} alt="" width="640" height="336" loading="lazy" decoding="async" className="w-full aspect-[640/336] object-cover bg-muted" />
              ) : (
                <span className="w-full aspect-[640/336] flex items-center justify-center bg-teal-50 dark:bg-muted text-teal-700" aria-hidden="true">
                  <Book className="h-8 w-8 opacity-70" />
                </span>
              )}
              <span className="flex flex-1 flex-col gap-2 p-5">
                <span className="font-heading font-bold text-foreground leading-snug group-hover:text-teal-700 transition-colors">{item.title}</span>
                {item.description && <span className="text-sm text-muted-foreground leading-relaxed line-clamp-3 flex-1">{item.description}</span>}
                <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-teal-700">
                  {t('articles.read')}
                  <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                </span>
              </span>
            </RouterLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
