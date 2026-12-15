import { Link as RouterLink } from 'react-router-dom';
import { Link } from '@/components/LocalizedLink';
import { useTranslation } from 'react-i18next';
import { FaArrowRight as ArrowRight, FaBookOpen as Book } from 'react-icons/fa';
import { usePageMeta } from '@/hooks/usePageMeta';
import { PAGE_META } from '@/lib/seo';
import { GUIDES } from '@/content/guides';
import { usePublishedArticles } from '@/hooks/useArticles';
import { articleLangs, articlePath, articleText, articleThumbUrl } from '@/lib/articleCore.js';
import { baseLang } from '@/lib/langPath';

/** /guides: list of guide articles. */
export default function Guides() {
  usePageMeta(PAGE_META['/guides']);
  const { t, i18n } = useTranslation();
  const englishOnly = (i18n?.language || 'en').split('-')[0] !== 'en';
  const lang = baseLang(i18n?.language);
  // Articles written at /admin/articles (newest first), then the built-in guides
  const { data: articles = [] } = usePublishedArticles();

  return (
    <div className="pt-6 md:pt-2 pb-16 px-3 sm:px-4">
      <div className="container max-w-4xl mx-auto">
        <header className="text-center space-y-3 mb-8 md:mb-10">
          <div className="inline-flex items-center gap-2 text-teal-700 text-xs font-bold uppercase tracking-widest">
            <Book className="h-3 w-3" aria-hidden="true" />
            PawConnect
          </div>
          <h1 className="text-3xl md:text-4xl font-heading font-bold text-foreground">{t('guides.title')}</h1>
          <p className="text-base text-muted-foreground max-w-xl mx-auto">{t('guides.subtitle')}</p>
          {englishOnly && <p className="text-xs text-muted-foreground">{t('guides.englishOnly')}</p>}
        </header>

        <ul className="grid gap-4 sm:grid-cols-2">
          {articles.map((article) => {
            const shown = articleLangs(article).includes(lang) ? lang : 'en';
            const { title, description } = articleText(article, shown);
            const thumb = articleThumbUrl(article.cover_url);
            return (
              <li key={article.id}>
                {/* Plain router link: the URL already carries the article's language */}
                <RouterLink
                  to={articlePath(article.slug, shown)}
                  className="group h-full flex flex-col overflow-hidden bg-white dark:bg-card border rounded-2xl shadow-sm hover:shadow-md hover:border-primary/30 transition-all"
                >
                  {thumb && <img src={thumb} alt="" width="640" height="336" loading="lazy" decoding="async" className="w-full aspect-[640/336] object-cover bg-muted" />}
                  <span className="flex flex-1 flex-col gap-3 p-5 md:p-6">
                    <h2 className="text-lg font-heading font-bold text-foreground group-hover:text-teal-700 transition-colors">{title}</h2>
                    <span className="text-sm text-muted-foreground leading-relaxed flex-1">{description}</span>
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-teal-700">
                      {t('guides.read')}
                      <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                    </span>
                  </span>
                </RouterLink>
              </li>
            );
          })}
          {GUIDES.map((guide) => (
            <li key={guide.slug}>
              <Link
                to={`/guides/${guide.slug}`}
                className="group h-full flex flex-col gap-3 p-5 md:p-6 bg-white dark:bg-card border rounded-2xl shadow-sm hover:shadow-md hover:border-primary/30 transition-all"
              >
                <h2 className="text-lg font-heading font-bold text-foreground group-hover:text-teal-700 transition-colors">{guide.title}</h2>
                <p className="text-sm text-muted-foreground leading-relaxed flex-1">{guide.description}</p>
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-teal-700">
                  {t('guides.read')}
                  <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
