import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { toast } from 'sonner';
import { FaArrowLeft as ArrowLeft, FaEye as Eye, FaImage as ImageIcon, FaPen as Pen, FaPlus as Plus, FaTrash as Trash } from 'react-icons/fa';
import ArticleBody from '@/components/ArticleBody';
import { Button } from '@/components/ui/button';
import { useAdminArticles, useDeleteArticle, useIsAdmin, useSaveArticle, type Article, type ArticleDraft } from '@/hooks/useArticles';
import { usePageMeta } from '@/hooks/usePageMeta';
import { NOINDEX_META } from '@/lib/seo';
import { articleCoverUrl, articleLangs, articlePath } from '@/lib/articleCore.js';
import { STATIC_ARTICLES } from '@/content/articles';

// Admin-only page (users.is_admin, enforced by the database functions), so its
// labels are English only.

type Lang = 'en' | 'si' | 'ta';
const LANG_TABS: { code: Lang; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'si', label: 'සිංහල' },
  { code: 'ta', label: 'தமிழ்' },
];

/** Built-in article addresses are taken (they are static pages). */
const RESERVED_SLUGS = new Set(STATIC_ARTICLES.map((a) => a.slug));

const EMPTY: ArticleDraft = {
  id: null,
  slug: '',
  title_en: '', description_en: '', body_en: '',
  title_si: '', description_si: '', body_si: '',
  title_ta: '', description_ta: '', body_ta: '',
  cover_url: '',
  published: false,
};

/** "How to Adopt a Dog!" -> "how-to-adopt-a-dog" */
const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 100);

const len = (s: string | null | undefined) => (s ?? '').trim().length;

/** Same rules as the CHECK constraints in the articles migration. Returns a list of problems. */
function validate(d: ArticleDraft): string[] {
  const problems: string[] = [];
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(d.slug) || d.slug.length < 3) problems.push('Web address: 3–100 lowercase letters, numbers and dashes.');
  if (RESERVED_SLUGS.has(d.slug)) problems.push('Web address is used by a built-in article. Choose another.');
  if (len(d.title_en) < 5 || len(d.title_en) > 120) problems.push('English title: 5–120 characters.');
  if (len(d.description_en) < 20 || len(d.description_en) > 300) problems.push('English summary: 20–300 characters.');
  if (len(d.body_en) < 50) problems.push('English article: at least 50 characters.');
  for (const l of ['si', 'ta'] as const) {
    const name = l === 'si' ? 'Sinhala' : 'Tamil';
    const parts = [d[`title_${l}`], d[`description_${l}`], d[`body_${l}`]].map(len);
    if (parts.some((n) => n > 0) && parts.some((n) => n === 0)) problems.push(`${name}: fill in title, summary and article, or leave all three empty.`);
    else if (parts[0] > 0 && (parts[0] < 5 || parts[1] < 20 || parts[2] < 50)) problems.push(`${name}: title ≥ 5, summary ≥ 20, article ≥ 50 characters.`);
  }
  return problems;
}

const toDraft = (a: Article): ArticleDraft => ({
  id: a.id,
  slug: a.slug,
  title_en: a.title_en, description_en: a.description_en, body_en: a.body_en,
  title_si: a.title_si ?? '', description_si: a.description_si ?? '', body_si: a.body_si ?? '',
  title_ta: a.title_ta ?? '', description_ta: a.description_ta ?? '', body_ta: a.body_ta ?? '',
  cover_url: a.cover_url ?? '',
  published: a.published,
});

const inputClass = 'w-full rounded-xl border border-border bg-white dark:bg-card px-3.5 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary/40';

function Editor({ initial, onDone }: { initial: ArticleDraft; onDone: () => void }) {
  const [draft, setDraft] = useState<ArticleDraft>(initial);
  const [tab, setTab] = useState<Lang>('en');
  const [slugTouched, setSlugTouched] = useState(!!initial.id);
  const [preview, setPreview] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const save = useSaveArticle();
  const problems = useMemo(() => validate(draft), [draft]);

  const set = <K extends keyof ArticleDraft>(key: K, value: ArticleDraft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const setText = (field: 'title' | 'description' | 'body', value: string) => {
    setDraft((d) => {
      const next = { ...d, [`${field}_${tab}`]: value } as ArticleDraft;
      if (field === 'title' && tab === 'en' && !slugTouched) next.slug = slugify(value);
      return next;
    });
  };

  const onCover = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const [{ compressImage, validateImageSize }, { uploadToCloudinary }] = await Promise.all([
        import('@/utils/imageCompression'),
        import('@/utils/cloudinary'),
      ]);
      if (!validateImageSize(file)) throw new Error('Photo is larger than 5 MB.');
      const url = await uploadToCloudinary(await compressImage(file));
      set('cover_url', url);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const onSave = async (publish: boolean) => {
    const next = { ...draft, published: publish };
    const issues = validate(next);
    if (issues.length) {
      toast.error(issues[0]);
      return;
    }
    try {
      const saved = await save.mutateAsync(next);
      setDraft(toDraft(saved));
      setSlugTouched(true);
      toast.success(publish ? 'Published. It is live now.' : 'Saved as a draft.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save');
    }
  };

  const cover = articleCoverUrl(draft.cover_url);
  const title = draft[`title_${tab}`] ?? '';
  const description = draft[`description_${tab}`] ?? '';
  const body = draft[`body_${tab}`] ?? '';

  return (
    <div className="space-y-6">
      <button type="button" onClick={onDone} className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3 w-3" /> All articles
      </button>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="space-y-5">
          {/* Language tabs */}
          <div className="flex gap-2 border-b border-border/60" role="tablist">
            {LANG_TABS.map(({ code, label }) => {
              const filled = len(draft[`title_${code}`]) > 0;
              return (
                <button
                  key={code}
                  type="button"
                  role="tab"
                  aria-selected={tab === code}
                  onClick={() => setTab(code)}
                  className={`px-4 h-10 rounded-t-xl text-sm font-bold transition-colors ${tab === code ? 'bg-[#e6f4ea] text-[#0f5a2c]' : 'bg-muted/60 text-muted-foreground hover:text-foreground'}`}
                >
                  {label}
                  {code !== 'en' && <span className="ml-1.5 text-[10px] font-semibold opacity-70">{filled ? '✓' : 'optional'}</span>}
                </button>
              );
            })}
          </div>

          <label className="block space-y-1.5">
            <span className="text-sm font-bold">Title</span>
            <input className={inputClass} value={title} onChange={(e) => setText('title', e.target.value)} maxLength={tab === 'en' ? 120 : 200} />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-bold">Summary <span className="font-normal text-muted-foreground">(shown in Google and on the articles list, 20–300 characters)</span></span>
            <textarea className={inputClass} rows={2} value={description} onChange={(e) => setText('description', e.target.value)} maxLength={tab === 'en' ? 300 : 500} />
            <span className="text-xs text-muted-foreground">{len(description)} characters</span>
          </label>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold">Article</span>
              <button type="button" onClick={() => setPreview((p) => !p)} className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700">
                {preview ? <Pen className="h-3 w-3" /> : <Eye className="h-3 w-3" />} {preview ? 'Edit' : 'Preview'}
              </button>
            </div>
            {preview ? (
              <div className="rounded-xl border border-border bg-white dark:bg-card p-5 min-h-[320px]">
                <h1 className="text-2xl font-heading font-bold mb-2">{title || 'Title'}</h1>
                <p className="text-muted-foreground mb-6">{description}</p>
                <ArticleBody source={body} />
              </div>
            ) : (
              <textarea className={`${inputClass} leading-relaxed`} rows={18} value={body} onChange={(e) => setText('body', e.target.value)} />
            )}
          </div>
        </div>

        <aside className="space-y-5">
          <label className="block space-y-1.5">
            <span className="text-sm font-bold">Web address</span>
            <div className="flex items-center rounded-xl border border-border bg-white dark:bg-card overflow-hidden">
              <span className="pl-3 text-xs text-muted-foreground whitespace-nowrap">/articles/</span>
              <input
                className="w-full bg-transparent px-1.5 py-2.5 text-sm outline-none"
                value={draft.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  set('slug', slugify(e.target.value));
                }}
              />
            </div>
            {draft.id && <span className="text-xs text-muted-foreground">Changing it breaks links people already shared.</span>}
          </label>

          <div className="space-y-2">
            <span className="text-sm font-bold">Cover photo</span>
            {cover ? (
              <img src={cover} alt="" className="w-full aspect-[1200/630] object-cover rounded-xl bg-muted" />
            ) : (
              <div className="w-full aspect-[1200/630] rounded-xl bg-muted flex items-center justify-center text-muted-foreground">
                <ImageIcon className="h-6 w-6" />
              </div>
            )}
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onCover} />
            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" disabled={uploading} onClick={() => fileRef.current?.click()}>
                {uploading ? 'Uploading…' : cover ? 'Change photo' : 'Upload photo'}
              </Button>
              {cover && (
                <Button type="button" variant="ghost" size="sm" onClick={() => set('cover_url', '')}>Remove</Button>
              )}
            </div>
            <span className="block text-xs text-muted-foreground">Landscape works best (it is cropped to 1200×630 for link previews).</span>
          </div>

          <div className="space-y-2 rounded-xl bg-muted/40 p-4 text-xs text-muted-foreground leading-relaxed">
            <p className="font-bold text-foreground">Formatting</p>
            <p><code>## Heading</code> · <code>### Smaller heading</code></p>
            <p><code>- bullet point</code> · <code>1. numbered step</code></p>
            <p><code>**bold**</code> · <code>[link text](/adopt/dogs)</code></p>
            <p>Leave an empty line between paragraphs.</p>
          </div>

          {problems.length > 0 && (
            <ul className="space-y-1 text-xs text-rose-700 list-disc pl-4">
              {problems.map((p) => <li key={p}>{p}</li>)}
            </ul>
          )}

          <div className="flex flex-col gap-2">
            <Button type="button" disabled={save.isPending || uploading} onClick={() => onSave(true)}>
              {draft.published ? 'Update published article' : 'Publish'}
            </Button>
            <Button type="button" variant="outline" disabled={save.isPending || uploading} onClick={() => onSave(false)}>
              {draft.published ? 'Unpublish (save as draft)' : 'Save draft'}
            </Button>
            {draft.id && draft.published && (
              <RouterLink to={articlePath(draft.slug)} target="_blank" className="text-center text-sm font-bold text-teal-700 hover:underline">
                View on the site
              </RouterLink>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function AdminArticles() {
  usePageMeta(NOINDEX_META['/admin/articles']);
  const { data: isAdmin, isLoading } = useIsAdmin();
  const { data: articles = [], isLoading: listLoading } = useAdminArticles(!!isAdmin);
  const remove = useDeleteArticle();
  const [editing, setEditing] = useState<ArticleDraft | null>(null);

  const onDelete = async (a: Article) => {
    if (!window.confirm(`Delete "${a.title_en}"? This can't be undone.`)) return;
    try {
      await remove.mutateAsync(a.id);
      toast.success('Article deleted.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete');
    }
  };

  return (
    <div className="bg-background pt-4 md:pt-2 pb-16 px-4">
      <div className="container max-w-6xl mx-auto">
        {isLoading ? (
          <div className="h-40 rounded-2xl bg-muted animate-pulse" />
        ) : !isAdmin ? (
          <div className="max-w-md mx-auto text-center space-y-2 py-16">
            <h1 className="text-2xl font-heading font-bold">Articles</h1>
            <p className="text-muted-foreground text-sm">Only PawConnect admins can write articles.</p>
          </div>
        ) : editing ? (
          <Editor key={editing.id ?? 'new'} initial={editing} onDone={() => setEditing(null)} />
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl md:text-3xl font-heading font-bold">Articles</h1>
                <p className="text-sm text-muted-foreground">Published articles appear on <RouterLink to="/articles" className="text-teal-700 font-semibold hover:underline">/articles</RouterLink> straight away.</p>
              </div>
              <Button type="button" onClick={() => setEditing(EMPTY)}>
                <Plus className="mr-2 h-3 w-3" /> New article
              </Button>
            </div>

            {listLoading ? (
              <div className="h-24 rounded-2xl bg-muted animate-pulse" />
            ) : articles.length === 0 ? (
              <p className="text-sm text-muted-foreground py-10 text-center">No articles yet. The five built-in articles stay on /articles too.</p>
            ) : (
              <ul className="divide-y divide-border/60 rounded-2xl border bg-card">
                {articles.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center gap-3 p-4">
                    <div className="flex-1 min-w-[200px]">
                      <p className="font-bold">{a.title_en}</p>
                      <p className="text-xs text-muted-foreground">
                        <span className={a.published ? 'text-[#0f5a2c] font-bold' : 'text-amber-700 font-bold'}>{a.published ? 'Published' : 'Draft'}</span>
                        {' · '}/articles/{a.slug}
                        {' · '}{articleLangs(a).join(', ').toUpperCase()}
                        {' · updated '}{new Date(a.updated_at).toLocaleDateString('en-GB')}
                      </p>
                    </div>
                    <Button type="button" variant="outline" size="sm" onClick={() => setEditing(toDraft(a))}>
                      <Pen className="mr-1.5 h-3 w-3" /> Edit
                    </Button>
                    <Button type="button" variant="ghost" size="sm" disabled={remove.isPending} onClick={() => onDelete(a)} aria-label={`Delete ${a.title_en}`}>
                      <Trash className="h-3 w-3 text-rose-600" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
