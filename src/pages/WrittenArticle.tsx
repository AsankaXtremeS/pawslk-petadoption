import { Link as RouterLink } from 'react-router-dom';
import { Link } from '@/components/LocalizedLink';
import { useTranslation } from 'react-i18next';
import { FaChevronRight as ChevronRight } from 'react-icons/fa';
import ArticleBody from '@/components/ArticleBody';
import { useArticle } from '@/hooks/useArticles';
import { usePageMeta } from '@/hooks/usePageMeta';
import { articleCoverUrl, articleJsonLd, articleLangs, articlePath, articleText, getArticleMeta } from '@/lib/articleCore.js';
import { LANGUAGES } from '@/lib/constants';
import NotFound from './NotFound';

/** An article written at /admin/articles, in the language of its URL (/guides/x, /si/guides/x, /ta/guides/x). */
export default function WrittenArticle({ slug, lang }: { slug: string; lang: 'en' | 'si' | 'ta' }) {
  const { t } = useTranslation();
  const { data: article, isLoading } = useArticle(slug);
  const available = article ? articleLangs(article) : [];
  usePageMeta(isLoading ? null : getArticleMeta(article ?? null, slug, lang));

  if (isLoading) {
    return (
      <div className="pt-4 md:pt-2 pb-16 px-3 sm:px-4" aria-busy="true">
        <div className="container max-w-3xl mx-auto bg-white dark:bg-card rounded-3xl border border-black/[0.04] shadow-sm p-5 sm:p-8 md:p-12 space-y-4">
        <div className="aspect-[1200/630] rounded-2xl bg-muted animate-pulse" />
        <div className="h-9 w-3/4 rounded-lg bg-muted animate-pulse" />
        <div className="h-5 w-full rounded bg-muted animate-pulse" />
        </div>
      </div>
    );
  }
  if (!article || !available.includes(lang)) return <NotFound />;

  const { title, description, body } = articleText(article, lang);
  const cover = articleCoverUrl(article.cover_url);
  const date = article.published_at || article.updated_at;
  const published = new Date(date).toLocaleDateString(lang === 'en' ? 'en-GB' : `${lang}-LK`, { day: 'numeric', month: 'long', year: 'numeric' });
  const otherLangs = available.filter((l) => l !== lang);

  return (
    <div className="pt-4 md:pt-2 pb-16 px-3 sm:px-4">
      {/* Light grey page, article in a white card (same as the built-in guides) */}
      {/* With a cover photo, laptops and desktops get two columns: photo left (sticky), text right */}
      <article
        className={`container ${cover ? 'max-w-6xl' : 'max-w-3xl'} mx-auto bg-white dark:bg-card rounded-3xl border border-black/[0.04] shadow-sm p-5 sm:p-8 md:p-12`}
        lang={lang}
      >
        <nav aria-label="Breadcrumb" className="mb-5">
          <ol className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted-foreground">
            <li><Link to="/" className="hover:text-foreground">{t('nav.home')}</Link></li>
            <li aria-hidden="true"><ChevronRight className="h-2.5 w-2.5" /></li>
            <li><Link to="/guides" className="hover:text-foreground">{t('guides.title')}</Link></li>
          </ol>
        </nav>

        <div className={cover ? 'lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-10 xl:gap-14 lg:items-start' : undefined}>
        {cover && (
          <div className="lg:sticky lg:top-24">
            <img
              src={cover}
              alt=""
              width="1200"
              height="630"
              fetchpriority="high"
              className="w-full h-auto rounded-2xl bg-muted mb-6 lg:mb-0"
            />
          </div>
        )}

        <div className="min-w-0">
        <header className="space-y-3 mb-8">
          <h1 className="text-3xl md:text-4xl font-heading font-bold text-foreground leading-tight">{title}</h1>
          <p className="text-base md:text-lg text-muted-foreground leading-relaxed">{description}</p>
          <p className="text-xs text-muted-foreground">{t('guides.updated', { date: published })}</p>
          {otherLangs.length > 0 && (
            <p className="text-sm">
              <span className="text-muted-foreground">{t('guides.readIn')} </span>
              {otherLangs.map((l, i) => (
                <span key={l}>
                  {i > 0 && ' · '}
                  {/* Plain router link: the target URL already carries its language */}
                  <RouterLink to={articlePath(article.slug, l)} lang={l} className="font-semibold text-teal-700 hover:underline">
                    {LANGUAGES.find((x) => x.code === l)?.nativeLabel ?? l}
                  </RouterLink>
                </span>
              ))}
            </p>
          )}
        </header>

        <ArticleBody source={body} />

        <p className="mt-10">
          <Link to="/guides" className="text-sm font-bold text-teal-700 hover:underline">{t('guides.more')}</Link>
        </p>
        </div>
        </div>

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd(article, lang)).replace(/</g, '\\u003c') }}
        />
      </article>
    </div>
  );
}
