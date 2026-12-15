-- =============================================
-- Articles (the /guides section), written by admins at /admin/articles.
--
-- Additive only: a new table, a new users.is_admin column (default false)
-- and new functions. Nothing existing is changed or removed.
-- Rollback: supabase/rollbacks/20261216000000_add_articles_rollback.sql
--
-- After applying, make your own account an admin (run once, with your number
-- written exactly as stored, e.g. 0771234567):
--   UPDATE public.users SET is_admin = true WHERE mobile = '<your mobile>';
-- =============================================

BEGIN;

-- 1. Admin flag. Not granted to anon/authenticated (users has column-level
--    grants), so the browser can neither read nor change it; only the
--    SECURITY DEFINER functions below look at it.
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS is_admin BOOLEAN NOT NULL DEFAULT false;

-- 2. Articles. English is required; a Sinhala or Tamil version is all three
--    fields or none. Bodies use the simple text format of the editor
--    (## headings, - lists, 1. lists, [links](https://...)).
CREATE TABLE IF NOT EXISTS public.articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE
    CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND char_length(slug) BETWEEN 3 AND 100),
  title_en TEXT NOT NULL CHECK (char_length(title_en) BETWEEN 5 AND 120),
  description_en TEXT NOT NULL CHECK (char_length(description_en) BETWEEN 20 AND 300),
  body_en TEXT NOT NULL CHECK (char_length(body_en) BETWEEN 50 AND 50000),
  title_si TEXT CHECK (title_si IS NULL OR char_length(title_si) BETWEEN 5 AND 200),
  description_si TEXT CHECK (description_si IS NULL OR char_length(description_si) BETWEEN 20 AND 500),
  body_si TEXT CHECK (body_si IS NULL OR char_length(body_si) BETWEEN 50 AND 80000),
  title_ta TEXT CHECK (title_ta IS NULL OR char_length(title_ta) BETWEEN 5 AND 200),
  description_ta TEXT CHECK (description_ta IS NULL OR char_length(description_ta) BETWEEN 20 AND 500),
  body_ta TEXT CHECK (body_ta IS NULL OR char_length(body_ta) BETWEEN 50 AND 80000),
  cover_url TEXT CHECK (cover_url IS NULL OR cover_url ~ '^https://res\.cloudinary\.com/'),
  published BOOLEAN NOT NULL DEFAULT false,
  published_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  author_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  CONSTRAINT articles_si_complete CHECK (
    (title_si IS NULL AND description_si IS NULL AND body_si IS NULL) OR
    (title_si IS NOT NULL AND description_si IS NOT NULL AND body_si IS NOT NULL)),
  CONSTRAINT articles_ta_complete CHECK (
    (title_ta IS NULL AND description_ta IS NULL AND body_ta IS NULL) OR
    (title_ta IS NOT NULL AND description_ta IS NOT NULL AND body_ta IS NOT NULL))
);

CREATE INDEX IF NOT EXISTS articles_published_at_idx ON public.articles (published_at DESC) WHERE published;

ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;

-- Everyone can read published articles; drafts and all writes go through the functions below.
DROP POLICY IF EXISTS "Published articles are public" ON public.articles;
CREATE POLICY "Published articles are public"
  ON public.articles FOR SELECT TO anon, authenticated
  USING (published);
REVOKE ALL ON public.articles FROM anon, authenticated;
GRANT SELECT ON public.articles TO anon, authenticated;

-- 3. The admin making this request (x-user-token header), or NULL.
CREATE OR REPLACE FUNCTION public._request_admin_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT u.id
  FROM public.users u
  WHERE u.is_admin
    AND u.user_token::text = coalesce(current_setting('request.headers', true)::json->>'x-user-token', '')
  LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public._request_admin_id() FROM PUBLIC, anon, authenticated;

-- 4. Is the caller an admin? (Shows the "Manage articles" link and the editor.)
CREATE OR REPLACE FUNCTION public.am_i_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public._request_admin_id() IS NOT NULL;
$$;
REVOKE ALL ON FUNCTION public.am_i_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.am_i_admin() TO anon, authenticated;

-- 5. All articles, drafts included, for the editor.
CREATE OR REPLACE FUNCTION public.admin_list_articles()
RETURNS SETOF public.articles
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public._request_admin_id() IS NULL THEN
    RAISE EXCEPTION 'Not allowed' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY SELECT * FROM public.articles ORDER BY updated_at DESC;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_list_articles() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_list_articles() TO anon, authenticated;

-- 6. Create (p_id NULL) or update an article. Empty translation fields are
--    stored as NULL. published_at is set the first time it is published.
CREATE OR REPLACE FUNCTION public.admin_save_article(
  p_id UUID,
  p_slug TEXT,
  p_title_en TEXT, p_description_en TEXT, p_body_en TEXT,
  p_title_si TEXT, p_description_si TEXT, p_body_si TEXT,
  p_title_ta TEXT, p_description_ta TEXT, p_body_ta TEXT,
  p_cover_url TEXT,
  p_published BOOLEAN
)
RETURNS public.articles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin UUID := public._request_admin_id();
  v_row public.articles;
BEGIN
  IF v_admin IS NULL THEN
    RAISE EXCEPTION 'Not allowed' USING ERRCODE = '42501';
  END IF;

  IF p_id IS NULL THEN
    INSERT INTO public.articles (
      slug, title_en, description_en, body_en,
      title_si, description_si, body_si,
      title_ta, description_ta, body_ta,
      cover_url, published, published_at, author_id)
    VALUES (
      lower(trim(p_slug)), trim(p_title_en), trim(p_description_en), trim(p_body_en),
      nullif(trim(p_title_si), ''), nullif(trim(p_description_si), ''), nullif(trim(p_body_si), ''),
      nullif(trim(p_title_ta), ''), nullif(trim(p_description_ta), ''), nullif(trim(p_body_ta), ''),
      nullif(trim(p_cover_url), ''), coalesce(p_published, false),
      CASE WHEN p_published THEN now() END, v_admin)
    RETURNING * INTO v_row;
  ELSE
    UPDATE public.articles SET
      slug = lower(trim(p_slug)),
      title_en = trim(p_title_en), description_en = trim(p_description_en), body_en = trim(p_body_en),
      title_si = nullif(trim(p_title_si), ''), description_si = nullif(trim(p_description_si), ''), body_si = nullif(trim(p_body_si), ''),
      title_ta = nullif(trim(p_title_ta), ''), description_ta = nullif(trim(p_description_ta), ''), body_ta = nullif(trim(p_body_ta), ''),
      cover_url = nullif(trim(p_cover_url), ''),
      published = coalesce(p_published, false),
      published_at = CASE
        WHEN coalesce(p_published, false) THEN coalesce(published_at, now())
        ELSE NULL
      END,
      updated_at = now()
    WHERE id = p_id
    RETURNING * INTO v_row;
    IF v_row.id IS NULL THEN
      RAISE EXCEPTION 'Article not found' USING ERRCODE = 'P0002';
    END IF;
  END IF;

  RETURN v_row;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_save_article(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_save_article(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, BOOLEAN) TO anon, authenticated;

-- 7. Delete an article.
CREATE OR REPLACE FUNCTION public.admin_delete_article(p_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public._request_admin_id() IS NULL THEN
    RAISE EXCEPTION 'Not allowed' USING ERRCODE = '42501';
  END IF;
  DELETE FROM public.articles WHERE id = p_id;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_delete_article(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_delete_article(UUID) TO anon, authenticated;

COMMIT;
