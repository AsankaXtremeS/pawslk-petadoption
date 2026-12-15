-- =============================================
-- ROLLBACK for 20261216000000_add_articles.sql
--
-- NOT a migration — run manually ONLY if you need to undo the feature.
-- Removes only what that migration added. Data lost: the articles written
-- at /admin/articles and the admin flag. Users, posts, comments etc. are untouched.
-- Optional, before running: export the articles first:
--   SELECT * FROM public.articles;
-- =============================================

BEGIN;

DROP FUNCTION IF EXISTS public.admin_delete_article(UUID);
DROP FUNCTION IF EXISTS public.admin_save_article(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, BOOLEAN);
DROP FUNCTION IF EXISTS public.admin_list_articles();
DROP FUNCTION IF EXISTS public.am_i_admin();
DROP FUNCTION IF EXISTS public._request_admin_id();
DROP TABLE IF EXISTS public.articles;
ALTER TABLE public.users DROP COLUMN IF EXISTS is_admin;

COMMIT;
