// supabase-js is imported on demand so it stays out of the app's entry chunk (main.tsx uses this file).
const loadSupabase = () => import('@/utils/supabase');

/** Route of the page the reset email links to. Must be in Supabase Auth's redirect URL allow-list. */
export const RESET_PASSWORD_PATH = '/reset-password';

/** Seconds to wait before another email can be requested (Supabase also enforces ~60s). */
export const EMAIL_RESEND_COOLDOWN = 60;

/**
 * Practical email format check (applied to the lowercased address):
 * - local part: letters, digits and . _ % + - ' ; no leading, trailing or double dots
 * - domain: dot-separated labels of letters/digits/hyphens (not starting or
 *   ending with a hyphen), ending in a 2–63 letter TLD (.com, .lk, .co.uk …)
 */
const EMAIL_LOCAL_RE = /^[a-z0-9_%+'-]+(\.[a-z0-9_%+'-]+)*$/;
const EMAIL_DOMAIN_RE = /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  const clean = normalizeEmail(email);
  if (clean.length > 254) return false;

  const at = clean.lastIndexOf('@');
  if (at <= 0) return false;
  const local = clean.slice(0, at);
  const domain = clean.slice(at + 1);

  return local.length <= 64 && EMAIL_LOCAL_RE.test(local) && EMAIL_DOMAIN_RE.test(domain);
}

/** "kamal.perera@gmail.com" -> "ka***@gmail.com" */
export function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!domain) return email;
  const visible = local.length <= 2 ? local.slice(0, 1) : local.slice(0, 2);
  return `${visible}***@${domain}`;
}

/** Codes are digits only; Supabase sends 6 by default (configurable up to 10). */
export function cleanOtpCode(code: string): string {
  return code.replace(/\D/g, '').slice(0, 10);
}

export function isValidOtpCode(code: string): boolean {
  return /^\d{6,10}$/.test(code);
}

export interface RecoveryHash {
  /** The URL carries a session from a reset link */
  hasSession: boolean;
  /** Supabase sent back an error (expired / already used link) */
  error: string | null;
}

/** Reads the `#access_token=…&type=recovery` or `#error=…` fragment from a reset link. */
export function parseRecoveryHash(hash: string): RecoveryHash {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const error = params.get('error_description') || params.get('error_code') || params.get('error');
  if (error) return { hasSession: false, error };
  return { hasSession: !!params.get('access_token'), error: null };
}

/**
 * If Supabase redirected a reset link to the wrong page (e.g. the Site URL
 * because /reset-password is missing from the redirect allow-list), send the
 * browser to /reset-password with the same fragment so the link still works.
 * Call once at startup, before rendering.
 */
export function redirectStrayRecoveryLink(): void {
  if (typeof window === 'undefined') return;
  const { hash, pathname } = window.location;
  if (pathname !== RESET_PASSWORD_PATH && /(^#|&)type=recovery(&|$)/.test(hash)) {
    window.location.replace(`${RESET_PASSWORD_PATH}${hash}`);
  }
}

/**
 * Ask Supabase to email a password reset link. Supabase does not reveal
 * whether the email exists, so the UI must always show a neutral message.
 */
export async function requestPasswordReset(email: string): Promise<void> {
  const { createRecoveryClient } = await loadSupabase();
  const client = createRecoveryClient();
  const { error } = await client.auth.resetPasswordForEmail(normalizeEmail(email), {
    redirectTo: `${window.location.origin}${RESET_PASSWORD_PATH}`,
  });
  if (error) throw new Error(error.message);
}

/** Email a one-time code to verify a recovery email (creates the Auth identity if needed). */
export async function sendRecoveryEmailCode(email: string): Promise<void> {
  const { createRecoveryClient } = await loadSupabase();
  const client = createRecoveryClient();
  const { error } = await client.auth.signInWithOtp({
    email: normalizeEmail(email),
    options: { shouldCreateUser: true },
  });
  if (error) throw new Error(error.message);
}
