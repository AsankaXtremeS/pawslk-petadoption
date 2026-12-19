import { useLocation, useParams } from 'react-router-dom';
import { Link } from '@/components/LocalizedLink';
import { useTranslation } from 'react-i18next';
import { FaArrowRight as ArrowRight, FaChevronRight as ChevronRight } from 'react-icons/fa';
import { usePageMeta } from '@/hooks/usePageMeta';
import { PAGE_META, SITE_NAME, SITE_URL, absoluteUrl } from '@/lib/seo';
import { findStaticArticle, staticArticleText, type StaticArticle, type StaticArticleBlock } from '@/content/articles';
import { readingMinutes } from '@/lib/articleCore.js';
import RelatedArticles from '@/components/RelatedArticles';
import ShareButtons from '@/components/ShareButtons';
import { splitLangPath } from '@/lib/langPath';
import NotFound from './NotFound';
import WrittenArticle from './WrittenArticle';

function Block({ block }: { block: StaticArticleBlock }) {
  if (block.type === 'p') return <p>{block.text}</p>;
  const List = block.ordered ? 'ol' : 'ul';
  return (
    <List className={`${block.ordered ? 'list-decimal' : 'list-disc'} pl-5 space-y-1.5 marker:text-teal-700`}>
      {block.items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </List>
  );
}

/**
 * /articles/:slug — a built-in article (src/content/articles.ts, English only), or
 * an article written at /admin/articles, which can also be at /si/… and /ta/….
 */
export default function ArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  const { pathname } = useLocation();
  const lang = splitLangPath(pathname).lang ?? 'en';
  const article = findStaticArticle(slug);
  if (article) return lang === 'en' ? <BuiltInArticle article={article} /> : <NotFound />;
  return <WrittenArticle slug={slug ?? ''} lang={lang} />;
}

function BuiltInArticle({ article }: { article: StaticArticle }) {
  const path = `/articles/${article.slug}`;
  usePageMeta(PAGE_META[path]);
  const { t, i18n } = useTranslation();

  const englishOnly = (i18n?.language || 'en').split('-')[0] !== 'en';
  const updated = new Date(`${article.updated}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  // Article structured data (the breadcrumbs come from PAGE_META via usePageMeta / the prerender)
  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.description,
    datePublished: article.updated,
    dateModified: article.updated,
    inLanguage: 'en',
    mainEntityOfPage: absoluteUrl(path),
    image: `${SITE_URL}/og-image.jpg`,
    author: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
    publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL, logo: { '@type': 'ImageObject', url: `${SITE_URL}/icon-512.png` } },
  };

  return (
    <div className="pt-4 md:pt-2 pb-16 px-3 sm:px-4">
      {/* Light grey page, article in a white card */}
      <article className="container max-w-3xl mx-auto bg-white dark:bg-card rounded-3xl border border-black/[0.04] shadow-sm p-5 sm:p-8 md:p-12">
        <nav aria-label="Breadcrumb" className="mb-5">
          <ol className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted-foreground">
            <li><Link to="/" className="hover:text-foreground">{t('nav.home')}</Link></li>
            <li aria-hidden="true"><ChevronRight className="h-2.5 w-2.5" /></li>
            <li><Link to="/articles" className="hover:text-foreground">{t('nav.articles')}</Link></li>
          </ol>
        </nav>

        <header className="space-y-4 mb-8">
          <h1 className="text-3xl md:text-4xl font-heading font-bold text-foreground leading-tight">{article.title}</h1>
          <p className="text-base md:text-lg text-muted-foreground leading-relaxed">{article.description}</p>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted-foreground">
            <span className="font-semibold text-foreground">{t('articles.by')}</span>
            <span aria-hidden="true">·</span>
            <span>{t('articles.updated', { date: updated })}</span>
            <span aria-hidden="true">·</span>
            <span>{t('articles.minRead', { count: readingMinutes(staticArticleText(article)) })}</span>
          </p>
          {englishOnly && <p className="text-xs text-muted-foreground">{t('articles.englishOnly')}</p>}
          <ShareButtons path={path} title={article.title} className="pt-4 border-t border-border/60" />
        </header>

        <div className="space-y-8 text-[15px] md:text-base leading-relaxed text-slate-700 dark:text-foreground/90">
          {article.sections.map((section) => (
            <section key={section.heading} className="space-y-3">
              <h2 className="text-xl md:text-2xl font-heading font-bold text-foreground">{section.heading}</h2>
              {section.blocks.map((block, i) => (
                <Block key={i} block={block} />
              ))}
            </section>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          {article.links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-primary text-primary-foreground text-sm font-bold shadow-sm hover:bg-primary/90 transition-colors"
            >
              {link.label}
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          ))}
        </div>

        <ShareButtons path={path} title={article.title} label={t('articles.shareThis')} className="mt-10 pt-6 border-t border-border/60" />

        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd).replace(/</g, '\\u003c') }} />
      </article>

      <RelatedArticles currentSlug={article.slug} lang="en" className="container max-w-3xl mx-auto mt-12" />
    </div>
  );
}
