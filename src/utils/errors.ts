/**
 * Sanitize database/API errors into user-friendly messages.
 * NEVER expose raw Postgres/Supabase errors to end users.
 */
export function friendlyError(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const raw = err instanceof Error ? err.message : typeof err === 'string' ? err : '';

  // Map known technical errors to friendly messages
  const map: [RegExp, string][] = [
    // Supabase Auth (email recovery flow)
    [/Token has expired or is invalid|otp_expired/i, 'That code is wrong or has expired. Please request a new one.'],
    [/only request this after/i, 'Please wait a minute before requesting another email.'],
    [/Signups not allowed/i, 'Email verification is turned off. Please contact the admin.'],
    [/not authorized|Error sending .*email/i, 'We couldn\'t send the email right now. Please try again later or contact the admin.'],
    [/permission denied/i, 'You don\'t have permission to do that.'],
    [/violates unique constraint.*mobile/i, 'This phone number is already registered.'],
    [/violates unique constraint/i, 'A record with that information already exists.'],
    [/No account found/i, 'No account found with this number. Please sign up first.'],
    [/Failed to check existing user/i, 'Connection error. Please try again.'],
    [/Failed to (register|update|delete|look up)/i, 'Operation failed. Please try again.'],
    [/Name too long/i, 'Name is too long (max 100 characters).'],
    [/Mobile number too long/i, 'Phone number is too long.'],
    [/Invalid language/i, 'Invalid language selection.'],
    [/row-level security/i, 'You don\'t have permission to do that.'],
    [/JWT/i, 'Session expired. Please log in again.'],
    [/NetworkError|fetch|ECONNREFUSED/i, 'Network error. Check your connection and try again.'],
    [/rate limit/i, 'Too many attempts. Please wait and try again.'],
    [/timeout/i, 'Request timed out. Please try again.'],
  ];

  for (const [pattern, message] of map) {
    if (pattern.test(raw)) return message;
  }

  // If the raw message looks safe (short, no SQL/technical jargon)
  if (raw.length > 0 && raw.length < 100 && !/\b(sql|table|column|policy|row|constraint|postgres|supabase)\b/i.test(raw)) {
    return raw;
  }

  return fallback;
}

/**
 * Known server / Supabase Auth messages -> translation keys (en/si/ta).
 * Used by the login, registration, password-reset and recovery-email
 * screens so errors appear in the user's selected language.
 */
const ERROR_KEYS: [RegExp, string][] = [
  // Login / registration (database functions)
  [/No account found/i, 'errors.noAccount'],
  [/Invalid current password/i, 'profile.email.wrongPassword'],
  [/Invalid password/i, 'errors.invalidPassword'],
  [/Too many failed attempts/i, 'errors.tooManyAttempts'],
  [/account with this mobile number already exists|violates unique constraint.*mobile/i, 'errors.mobileExists'],
  [/Password must be at least 6|New password must be at least 6/i, 'auth.errors.passwordLength'],
  [/Name too long/i, 'errors.nameTooLong'],
  [/Mobile number too long/i, 'errors.mobileTooLong'],
  // Recovery email / password reset
  [/already linked to another account/i, 'errors.emailInUse'],
  [/Email is not verified/i, 'errors.emailNotVerified'],
  [/No account is linked to this email/i, 'errors.noLinkedAccount'],
  [/Reset link is invalid or has expired/i, 'auth.reset.invalidTitle'],
  // Supabase Auth
  [/Token has expired or is invalid|otp_expired/i, 'errors.codeInvalid'],
  [/only request this after/i, 'errors.waitBeforeResend'],
  [/Signups not allowed/i, 'errors.emailSignupOff'],
  [/not authorized|Error sending .*email/i, 'errors.emailSendFailed'],
  [/rate limit/i, 'errors.rateLimit'],
  // Generic
  [/Unauthorized|JWT/i, 'errors.sessionExpired'],
  [/NetworkError|Failed to fetch|fetch failed|ECONNREFUSED|Load failed/i, 'errors.network'],
  [/timeout|timed out/i, 'errors.timeout'],
];

/** The translation key for a known error message, or null if unknown. */
export function errorKey(err: unknown): string | null {
  const raw = err instanceof Error ? err.message : typeof err === 'string' ? err : '';
  for (const [pattern, key] of ERROR_KEYS) {
    if (pattern.test(raw)) return key;
  }
  return null;
}

/**
 * Like friendlyError, but returns text in the selected language.
 * Unknown errors fall back to `fallbackKey` (raw server text is never shown).
 */
export function translateError(err: unknown, t: (key: string) => string, fallbackKey = 'errors.generic'): string {
  return t(errorKey(err) ?? fallbackKey);
}
