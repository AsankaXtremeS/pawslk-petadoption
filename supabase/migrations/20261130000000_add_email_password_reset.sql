-- =============================================
-- Migration: Self-service password reset by email (2026-11-30)
--
-- ADDITIVE ONLY. This migration:
--   * adds two NULLABLE columns to public.users (existing rows stay NULL);
--   * adds new functions and one cleanup trigger.
-- It does NOT update existing rows, and does NOT change secure_login,
-- secure_register, update_password, get_my_profile or any RLS policy.
--
-- Design: login stays mobile + password (bcrypt in public.users) with the
-- x-user-token header. Supabase Auth is used ONLY to verify a recovery
-- email (6-digit code) and to send/verify the reset link. A PawConnect
-- account is linked to its Supabase Auth identity via users.auth_user_id.
--
-- Rollback: supabase/rollbacks/20261130000000_add_email_password_reset_rollback.sql
-- =============================================


-- =========================================
-- 1. New nullable columns (no data is written)
-- =========================================
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS auth_user_id UUID;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'users_auth_user_id_fkey' AND conrelid = 'public.users'::regclass
  ) THEN
    ALTER TABLE public.users
      ADD CONSTRAINT users_auth_user_id_fkey
      FOREIGN KEY (auth_user_id) REFERENCES auth.users(id) ON DELETE SET NULL;
  END IF;
END $$;

-- One PawConnect account per Auth identity, and one per linked email.
-- (If an identity is deleted from the dashboard, auth_user_id becomes NULL
-- and the stale email no longer blocks anyone.)
CREATE UNIQUE INDEX IF NOT EXISTS users_auth_user_id_key
  ON public.users (auth_user_id) WHERE auth_user_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_key
  ON public.users (lower(email)) WHERE auth_user_id IS NOT NULL;

-- PRIVACY: no GRANT on the new columns. Column-level grants on public.users
-- are explicit lists (see 20260416071500 and 20261016000000), so anon and
-- authenticated can NOT select or update email / auth_user_id directly.
-- They are only reachable through the SECURITY DEFINER functions below.


-- =========================================
-- 2. Internal helper: delete an Auth identity that is no
--    longer linked to any PawConnect account. Best effort:
--    if the database role may not delete from auth.users,
--    it just leaves the (harmless, unlinked) identity behind.
-- =========================================
CREATE OR REPLACE FUNCTION public._delete_unlinked_auth_identity(p_auth_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_auth_id IS NULL THEN
    RETURN;
  END IF;

  -- Never delete an identity that is still linked to an account
  IF EXISTS (SELECT 1 FROM public.users u WHERE u.auth_user_id = p_auth_id) THEN
    RETURN;
  END IF;

  BEGIN
    DELETE FROM auth.users WHERE auth.users.id = p_auth_id;
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'Could not delete unlinked auth identity %', p_auth_id;
  END;
END;
$$;

-- Supabase grants EXECUTE on new public functions to anon/authenticated
-- by default. This one is internal only.
REVOKE ALL ON FUNCTION public._delete_unlinked_auth_identity(UUID) FROM PUBLIC, anon, authenticated;


-- =========================================
-- 3. link_recovery_email(current_password)
--    Called right after the user verified the 6-digit email code.
--    The request carries BOTH:
--      * the Supabase Auth JWT  -> auth.uid() = verified email identity
--      * the x-user-token header -> which PawConnect account to link
--    and the CURRENT PASSWORD is required: otherwise anyone holding a
--    logged-in device could link their own email and reset the password.
--    Wrong passwords count towards the same 5-attempt lockout as login,
--    and return NULL instead of raising so the counter is not rolled back.
-- =========================================
CREATE OR REPLACE FUNCTION public.link_recovery_email(p_current_password TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_token TEXT := coalesce(current_setting('request.headers', true)::json->>'x-user-token', '');
  v_auth_id UUID := auth.uid();
  v_user RECORD;
  v_email TEXT;
  v_confirmed_at TIMESTAMP WITH TIME ZONE;
BEGIN
  IF v_auth_id IS NULL THEN
    RAISE EXCEPTION 'Email is not verified yet';
  END IF;

  SELECT u.id, u.auth_user_id, u.password_hash, u.failed_login_attempts, u.locked_until
  INTO v_user
  FROM public.users u
  WHERE v_token <> '' AND u.user_token::text = v_token;

  IF v_user.id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF v_user.locked_until IS NOT NULL AND v_user.locked_until > now() THEN
    RAISE EXCEPTION 'Too many failed attempts. Please try again in 15 minutes.';
  END IF;

  IF v_user.password_hash IS NULL
     OR v_user.password_hash != extensions.crypt(coalesce(p_current_password, ''), v_user.password_hash) THEN
    UPDATE public.users
    SET failed_login_attempts = CASE WHEN v_user.failed_login_attempts + 1 >= 5 THEN 0 ELSE v_user.failed_login_attempts + 1 END,
        locked_until = CASE WHEN v_user.failed_login_attempts + 1 >= 5 THEN now() + interval '15 minutes' ELSE NULL END
    WHERE public.users.id = v_user.id;
    RETURN NULL; -- NULL = wrong current password
  END IF;

  SELECT lower(au.email), au.email_confirmed_at INTO v_email, v_confirmed_at
  FROM auth.users au
  WHERE au.id = v_auth_id;

  IF v_email IS NULL OR v_confirmed_at IS NULL THEN
    RAISE EXCEPTION 'Email is not verified yet';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.users u
    WHERE u.id <> v_user.id
      AND u.auth_user_id IS NOT NULL
      AND (u.auth_user_id = v_auth_id OR lower(u.email) = v_email)
  ) THEN
    RAISE EXCEPTION 'This email is already linked to another account';
  END IF;

  UPDATE public.users
  SET email = v_email,
      auth_user_id = v_auth_id,
      failed_login_attempts = 0,
      locked_until = NULL
  WHERE public.users.id = v_user.id;

  -- Changing to a different email: remove the old, now unlinked identity
  IF v_user.auth_user_id IS NOT NULL AND v_user.auth_user_id <> v_auth_id THEN
    PERFORM public._delete_unlinked_auth_identity(v_user.auth_user_id);
  END IF;

  RETURN v_email;
END;
$$;

REVOKE ALL ON FUNCTION public.link_recovery_email(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.link_recovery_email(TEXT) TO authenticated;


-- =========================================
-- 4. get_my_recovery_email()  (x-user-token)
--    New function so get_my_profile keeps its return type.
-- =========================================
CREATE OR REPLACE FUNCTION public.get_my_recovery_email()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_token TEXT := coalesce(current_setting('request.headers', true)::json->>'x-user-token', '');
  v_email TEXT;
BEGIN
  SELECT u.email INTO v_email
  FROM public.users u
  WHERE v_token <> ''
    AND u.user_token::text = v_token
    AND u.auth_user_id IS NOT NULL;

  RETURN v_email;
END;
$$;

REVOKE ALL ON FUNCTION public.get_my_recovery_email() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_recovery_email() TO anon, authenticated;


-- =========================================
-- 5. unlink_recovery_email()  (x-user-token)
-- =========================================
CREATE OR REPLACE FUNCTION public.unlink_recovery_email()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_token TEXT := coalesce(current_setting('request.headers', true)::json->>'x-user-token', '');
  v_user_id UUID;
  v_old_auth_id UUID;
BEGIN
  SELECT u.id, u.auth_user_id INTO v_user_id, v_old_auth_id
  FROM public.users u
  WHERE v_token <> '' AND u.user_token::text = v_token;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  UPDATE public.users
  SET email = NULL,
      auth_user_id = NULL
  WHERE public.users.id = v_user_id;

  PERFORM public._delete_unlinked_auth_identity(v_old_auth_id);

  RETURN TRUE;
END;
$$;

REVOKE ALL ON FUNCTION public.unlink_recovery_email() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.unlink_recovery_email() TO anon, authenticated;


-- =========================================
-- 6. complete_password_reset(new_password)
--    Called from /reset-password with the session created by the
--    reset link (or reset code). Only accepts a FRESH email-verified
--    session (< 30 min). Supabase records reset links/codes as amr
--    method "otp" (implicit flow); "recovery"/"magiclink" are accepted
--    for other flows. Sets the new bcrypt hash, rotates
--    user_token (logs out other devices) and clears the lockout.
--    Returns the same shape as secure_login so the app logs in.
-- =========================================
CREATE OR REPLACE FUNCTION public.complete_password_reset(p_new_password TEXT)
RETURNS TABLE (
  id UUID,
  name TEXT,
  mobile TEXT,
  country_code TEXT,
  language TEXT,
  user_token UUID
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
#variable_conflict use_column
DECLARE
  v_auth_id UUID := auth.uid();
  v_recent BOOLEAN;
  v_user_id UUID;
BEGIN
  IF v_auth_id IS NULL THEN
    RAISE EXCEPTION 'Reset link is invalid or has expired';
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM jsonb_array_elements(coalesce(auth.jwt()->'amr', '[]'::jsonb)) AS e
    WHERE e->>'method' IN ('recovery', 'otp', 'magiclink')
      AND to_timestamp((e->>'timestamp')::double precision) > now() - interval '30 minutes'
  ) INTO v_recent;

  IF NOT coalesce(v_recent, FALSE) THEN
    RAISE EXCEPTION 'Reset link is invalid or has expired';
  END IF;

  IF p_new_password IS NULL OR length(p_new_password) < 6 THEN
    RAISE EXCEPTION 'Password must be at least 6 characters';
  END IF;

  UPDATE public.users AS u
  SET password_hash = extensions.crypt(p_new_password, extensions.gen_salt('bf')),
      user_token = gen_random_uuid(),
      failed_login_attempts = 0,
      locked_until = NULL
  WHERE u.auth_user_id = v_auth_id
  RETURNING u.id INTO v_user_id;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'No account is linked to this email';
  END IF;

  RETURN QUERY
    SELECT u.id, u.name, u.mobile, u.country_code, u.language, u.user_token
    FROM public.users u
    WHERE u.id = v_user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.complete_password_reset(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_password_reset(TEXT) TO authenticated;


-- =========================================
-- 7. Deleting a PawConnect account also removes its
--    Auth identity (best effort, see helper above).
-- =========================================
CREATE OR REPLACE FUNCTION public.handle_user_deleted_cleanup_auth()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public._delete_unlinked_auth_identity(OLD.auth_user_id);
  RETURN OLD;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_user_deleted_cleanup_auth() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_user_deleted_cleanup_auth ON public.users;
CREATE TRIGGER on_user_deleted_cleanup_auth
  AFTER DELETE ON public.users
  FOR EACH ROW
  WHEN (OLD.auth_user_id IS NOT NULL)
  EXECUTE FUNCTION public.handle_user_deleted_cleanup_auth();


COMMENT ON COLUMN public.users.email IS 'Verified recovery email (lowercase). Private: only via SECURITY DEFINER functions.';
COMMENT ON COLUMN public.users.auth_user_id IS 'Linked Supabase Auth identity, used only for email password reset.';
