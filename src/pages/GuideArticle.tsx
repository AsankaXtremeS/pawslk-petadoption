import { useLocation, useParams } from 'react-router-dom';
import { Link } from '@/components/LocalizedLink';
import { useTranslation } from 'react-i18next';
import { FaArrowRight as ArrowRight, FaChevronRight as ChevronRight } from 'react-icons/fa';
import { usePageMeta } from '@/hooks/usePageMeta';
import { PAGE_META, SITE_NAME, SITE_URL, absoluteUrl } from '@/lib/seo';
import { GUIDES, findGuide, type Guide, type GuideBlock } from '@/content/guides';
import { splitLangPath } from '@/lib/langPath';
import NotFound from './NotFound';
import WrittenArticle from './WrittenArticle';

function Block({ block }: { block: GuideBlock }) {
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
 * /guides/:slug — a built-in guide (src/content/guides.ts, English only), or an
 * article written at /admin/articles, which can also be at /si/… and /ta/….
 */
export default function GuideArticle() {
  const { slug } = useParams<{ slug: string }>();
  const { pathname } = useLocation();
  const lang = splitLangPath(pathname).lang ?? 'en';
  const guide = findGuide(slug);
  if (guide) return lang === 'en' ? <BuiltInGuide guide={guide} /> : <NotFound />;
  return <WrittenArticle slug={slug ?? ''} lang={lang} />;
}

function BuiltInGuide({ guide }: { guide: Guide }) {
  const path = `/guides/${guide.slug}`;
  usePageMeta(PAGE_META[path]);
  const { t, i18n } = useTranslation();

  const englishOnly = (i18n?.language || 'en').split('-')[0] !== 'en';
  const updated = new Date(`${guide.updated}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const others = GUIDES.filter((g) => g.slug !== guide.slug).slice(0, 3);
  // Article structured data (the breadcrumbs come from PAGE_META via usePageMeta / the prerender)
  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: guide.title,
    description: guide.description,
    datePublished: guide.updated,
    dateModified: guide.updated,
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
            <li><Link to="/guides" className="hover:text-foreground">{t('guides.title')}</Link></li>
          </ol>
        </nav>

        <header className="space-y-3 mb-8">
          <h1 className="text-3xl md:text-4xl font-heading font-bold text-foreground leading-tight">{guide.title}</h1>
          <p className="text-base md:text-lg text-muted-foreground leading-relaxed">{guide.description}</p>
          <p className="text-xs text-muted-foreground">
            {t('guides.updated', { date: updated })}
            {englishOnly && <> · {t('guides.englishOnly')}</>}
          </p>
        </header>

        <div className="space-y-8 text-[15px] md:text-base leading-relaxed text-slate-700 dark:text-foreground/90">
          {guide.sections.map((section) => (
            <section key={section.heading} className="space-y-3">
              <h2 className="text-xl md:text-2xl font-heading font-bold text-foreground">{section.heading}</h2>
              {section.blocks.map((block, i) => (
                <Block key={i} block={block} />
              ))}
            </section>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          {guide.links.map((link) => (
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

        <aside className="mt-12 pt-8 border-t border-border/50">
          <h2 className="text-lg font-heading font-bold mb-4">{t('guides.more')}</h2>
          <ul className="space-y-2">
            {others.map((g) => (
              <li key={g.slug}>
                <Link to={`/guides/${g.slug}`} className="text-sm font-semibold text-teal-700 hover:underline">{g.title}</Link>
              </li>
            ))}
          </ul>
        </aside>

        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd).replace(/</g, '\\u003c') }} />
      </article>
    </div>
  );
}
