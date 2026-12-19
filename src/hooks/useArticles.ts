import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase, createSecureClient } from '@/utils/supabase';
import { useUser } from '@/contexts/UserContext';
import { ARTICLE_DATA_ID, type Article } from '@/lib/articleCore.js';

export type { Article } from '@/lib/articleCore.js';

/** Columns for the /articles list (no article bodies). */
const LIST_COLUMNS = 'id,slug,title_en,description_en,title_si,description_si,title_ta,description_ta,body_si,body_ta,cover_url,published,published_at,created_at,updated_at';

/** Published articles, newest first. Empty (not an error) before the articles migration is applied. */
export function usePublishedArticles() {
  return useQuery({
    queryKey: ['articles', 'published'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('articles')
        .select(LIST_COLUMNS)
        .eq('published', true)
        .order('published_at', { ascending: false });
      if (error) {
        console.warn('Articles unavailable:', error.message);
        return [] as Article[];
      }
      return (data ?? []) as unknown as Article[];
    },
    staleTime: 5 * 60 * 1000,
  });
}

/** The row api/article-page.js embeds in the page, read once, so the article renders straight away. */
function takeEmbeddedArticle(slug: string): Article | undefined {
  if (typeof document === 'undefined') return undefined;
  const el = document.getElementById(ARTICLE_DATA_ID);
  if (!el) return undefined;
  el.remove();
  try {
    const article = JSON.parse(el.textContent || 'null') as Article | null;
    return article?.slug === slug ? article : undefined;
  } catch {
    return undefined;
  }
}

/** A published article by slug (null when there is none). */
export function useArticle(slug: string | undefined) {
  return useQuery({
    queryKey: ['articles', 'slug', slug],
    initialData: () => (slug ? takeEmbeddedArticle(slug) : undefined),
    initialDataUpdatedAt: 0,
    queryFn: async () => {
      const { data, error } = await supabase.from('articles').select('*').eq('slug', slug!).eq('published', true).maybeSingle();
      if (error) throw error;
      return (data as Article | null) ?? null;
    },
    enabled: !!slug,
  });
}

/** Whether the logged-in user is an admin (users.is_admin, checked by the database). */
export function useIsAdmin() {
  const { user } = useUser();
  const token = user?.userToken;
  return useQuery({
    queryKey: ['am_i_admin', token],
    queryFn: async () => {
      const { data, error } = await createSecureClient(token!).rpc('am_i_admin');
      // Before the migration is applied the function doesn't exist: nobody is an admin
      if (error) return false;
      return data === true;
    },
    enabled: !!token,
    staleTime: 10 * 60 * 1000,
  });
}

/** All articles, drafts included (admins only). */
export function useAdminArticles(enabled: boolean) {
  const { user } = useUser();
  return useQuery({
    queryKey: ['articles', 'admin'],
    queryFn: async () => {
      const { data, error } = await createSecureClient(user!.userToken).rpc('admin_list_articles');
      if (error) throw error;
      return (data ?? []) as Article[];
    },
    enabled: enabled && !!user,
  });
}

export type ArticleDraft = Pick<
  Article,
  | 'slug' | 'title_en' | 'description_en' | 'body_en'
  | 'title_si' | 'description_si' | 'body_si'
  | 'title_ta' | 'description_ta' | 'body_ta'
  | 'cover_url' | 'published'
> & { id: string | null };

export function useSaveArticle() {
  const { user } = useUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (draft: ArticleDraft) => {
      const { data, error } = await createSecureClient(user!.userToken).rpc('admin_save_article', {
        p_id: draft.id,
        p_slug: draft.slug,
        p_title_en: draft.title_en,
        p_description_en: draft.description_en,
        p_body_en: draft.body_en,
        p_title_si: draft.title_si ?? '',
        p_description_si: draft.description_si ?? '',
        p_body_si: draft.body_si ?? '',
        p_title_ta: draft.title_ta ?? '',
        p_description_ta: draft.description_ta ?? '',
        p_body_ta: draft.body_ta ?? '',
        p_cover_url: draft.cover_url ?? '',
        p_published: draft.published,
      });
      if (error) throw new Error(error.code === '23505' ? 'Another article already uses this web address (slug).' : error.message);
      return data as Article;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['articles'] }),
  });
}

export function useDeleteArticle() {
  const { user } = useUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await createSecureClient(user!.userToken).rpc('admin_delete_article', { p_id: id });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['articles'] }),
  });
}
