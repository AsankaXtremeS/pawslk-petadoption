import { Link as RouterLink } from 'react-router-dom';
import { Link } from '@/components/LocalizedLink';
import { useTranslation } from 'react-i18next';
import { FaChevronRight as ChevronRight } from 'react-icons/fa';
import ArticleBody from '@/components/ArticleBody';
import RelatedArticles from '@/components/RelatedArticles';
import ShareButtons from '@/components/ShareButtons';
import { useArticle } from '@/hooks/useArticles';
import { usePageMeta } from '@/hooks/usePageMeta';
import { articleCoverUrl, articleJsonLd, articleLangs, articlePath, articleText, getArticleMeta, readingMinutes } from '@/lib/articleCore.js';
import { LANGUAGES } from '@/lib/constants';
import NotFound from './NotFound';

const CARD = 'container mx-auto bg-white dark:bg-card rounded-3xl border border-black/[0.04] shadow-sm p-5 sm:p-8 md:p-12';

/**
 * An article written at /admin/articles, in the language of its URL (/articles/x,
 * /si/articles/x, /ta/articles/x). Blog layout: a header with the cover photo beside
 * the title on laptops (stacked on phones), the text in a readable column, then
 * related articles. The static copy in articlePageBody (articleCore.js) matches it.
 */
export default function WrittenArticle({ slug, lang }: { slug: string; lang: 'en' | 'si' | 'ta' }) {
  const { t } = useTranslation();
  const { data: article, isLoading } = useArticle(slug);
  const available = article ? articleLangs(article) : [];
  usePageMeta(isLoading ? null : getArticleMeta(article ?? null, slug, lang));

  if (isLoading) {
    return (
      <div className="pt-4 md:pt-2 pb-16 px-3 sm:px-4" aria-busy="true">
        <div className={`${CARD} max-w-6xl lg:grid lg:grid-cols-2 lg:gap-12 space-y-4 lg:space-y-0`}>
          <div className="aspect-[1200/630] rounded-2xl bg-muted animate-pulse" />
          <div className="space-y-4">
            <div className="h-9 w-3/4 rounded-lg bg-muted animate-pulse" />
            <div className="h-5 w-full rounded bg-muted animate-pulse" />
          </div>
        </div>
      </div>
    );
  }
  if (!article || !available.includes(lang)) return <NotFound />;

  const { title, description, body } = articleText(article, lang);
  const cover = articleCoverUrl(article.cover_url);
  const width = cover ? 'max-w-6xl' : 'max-w-3xl';
  const date = article.published_at || article.updated_at;
  const published = new Date(date).toLocaleDateString(lang === 'en' ? 'en-GB' : `${lang}-LK`, { day: 'numeric', month: 'long', year: 'numeric' });
  const otherLangs = available.filter((l) => l !== lang);

  return (
    <div className="pt-4 md:pt-2 pb-16 px-3 sm:px-4">
      {/* Light grey page, article in a white card (same as the built-in articles) */}
      <article className={`${CARD} ${width}`} lang={lang}>
        <nav aria-label="Breadcrumb" className="mb-6">
          <ol className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted-foreground">
            <li><Link to="/" className="hover:text-foreground">{t('nav.home')}</Link></li>
            <li aria-hidden="true"><ChevronRight className="h-2.5 w-2.5" /></li>
            <li><Link to="/articles" className="hover:text-foreground">{t('nav.articles')}</Link></li>
          </ol>
        </nav>

        {/* Cover photo left, title right from 1024px; title first, then photo, on phones */}
        <header className={cover ? 'lg:grid lg:grid-cols-2 lg:gap-12 lg:items-center' : undefined}>
          <div className="space-y-4">
            <h1 className="text-3xl md:text-4xl xl:text-[2.6rem] font-heading font-bold text-foreground leading-tight">{title}</h1>
            <p className="text-base md:text-lg text-muted-foreground leading-relaxed">{description}</p>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted-foreground">
              <span className="font-semibold text-foreground">{t('articles.by')}</span>
              <span aria-hidden="true">·</span>
              <span>{t('articles.published', { date: published })}</span>
              <span aria-hidden="true">·</span>
              <span>{t('articles.minRead', { count: readingMinutes(body) })}</span>
            </p>
            {otherLangs.length > 0 && (
              <p className="text-sm">
                <span className="text-muted-foreground">{t('articles.readIn')} </span>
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
            <ShareButtons path={articlePath(article.slug, lang)} title={title ?? ''} className="pt-2" />
          </div>
          {cover && (
            <img
              src={cover}
              alt=""
              width="1200"
              height="630"
              fetchpriority="high"
              className="mt-6 lg:mt-0 lg:order-first w-full h-auto rounded-2xl bg-muted"
            />
          )}
        </header>

        {/* Readable line length (about 70 characters) */}
        <div className="max-w-[42rem] mx-auto mt-8 md:mt-12 pt-8 md:pt-10 border-t border-border/60">
          <ArticleBody source={body} />
          <ShareButtons
            path={articlePath(article.slug, lang)}
            title={title ?? ''}
            label={t('articles.shareThis')}
            className="mt-10 pt-6 border-t border-border/60"
          />
        </div>

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd(article, lang)).replace(/</g, '\\u003c') }}
        />
      </article>

      <RelatedArticles currentSlug={article.slug} lang={lang} className={`container ${width} mx-auto mt-12`} />
    </div>
  );
}
