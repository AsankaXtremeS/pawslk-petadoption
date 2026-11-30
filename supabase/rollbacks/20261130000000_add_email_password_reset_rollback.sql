-- =============================================
-- ROLLBACK for 20261130000000_add_email_password_reset.sql
--
-- NOT a migration — run manually ONLY if you need to undo the feature.
-- Removes only what that migration added. The only data lost is the
-- recovery emails users linked (public.users.email / auth_user_id).
-- Passwords, tokens, posts, comments etc. are untouched.
--
-- Optional, before running: list the Auth identities that will become
-- orphaned (delete them from Dashboard > Authentication > Users if wanted):
--   SELECT auth_user_id, email FROM public.users WHERE auth_user_id IS NOT NULL;
-- =============================================

BEGIN;

DROP TRIGGER IF EXISTS on_user_deleted_cleanup_auth ON public.users;
DROP FUNCTION IF EXISTS public.handle_user_deleted_cleanup_auth();
DROP FUNCTION IF EXISTS public.complete_password_reset(TEXT);
DROP FUNCTION IF EXISTS public.unlink_recovery_email();
DROP FUNCTION IF EXISTS public.get_my_recovery_email();
DROP FUNCTION IF EXISTS public.link_recovery_email(TEXT);
DROP FUNCTION IF EXISTS public._delete_unlinked_auth_identity(UUID);

DROP INDEX IF EXISTS public.users_email_lower_key;
DROP INDEX IF EXISTS public.users_auth_user_id_key;
ALTER TABLE public.users DROP CONSTRAINT IF EXISTS users_auth_user_id_fkey;
ALTER TABLE public.users
  DROP COLUMN IF EXISTS auth_user_id,
  DROP COLUMN IF EXISTS email;

COMMIT;
