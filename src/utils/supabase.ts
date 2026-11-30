import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase environment variables. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.');
}

/**
 * Default Supabase client — used for public reads and inserts.
 * Does NOT include user_token header.
 *
 * It never holds a Supabase Auth session: PawConnect logs in with
 * mobile + password (see UserContext). Supabase Auth is only used by the
 * separate recovery client below, for the email password-reset flow.
 */
export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
});

/**
 * Create a Supabase client with the user's secret token in headers.
 * Used ONLY for UPDATE operations that require ownership verification.
 * The x-user-token header is checked by RLS policies on the server.
 *
 * SECURITY: The user_token is a server-generated UUID secret that
 * only the legitimate user receives at registration/login time.
 * It is NOT the user's public ID — it's a separate secret stored
 * in the DB and in localStorage. An attacker would need to know
 * this token to modify any data.
 */
const secureClientsCache = new Map<string, SupabaseClient>();

export function createSecureClient(userToken: string): SupabaseClient {
  if (secureClientsCache.has(userToken)) {
    return secureClientsCache.get(userToken)!;
  }
  const client = createClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'x-user-token': userToken,
      },
    },
  });
  secureClientsCache.set(userToken, client);
  return client;
}

/**
 * Short-lived Supabase Auth client used ONLY for the email recovery flow:
 * verifying a recovery email (6-digit code) and resetting the password.
 *
 * - The session lives in memory only (never written to localStorage).
 * - Implicit flow, so a reset link opened on another device still works.
 * - When `userToken` is given, x-user-token is sent too. Unlike
 *   createSecureClient, Authorization is NOT overridden, so the request
 *   carries the Auth JWT and the database can read auth.uid().
 * - Only the /reset-password page sets `detectSessionInUrl`.
 */
export function createRecoveryClient(
  options: { userToken?: string; detectSessionInUrl?: boolean } = {},
): SupabaseClient {
  return createClient(supabaseUrl, supabaseKey, {
    auth: {
      flowType: 'implicit',
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: options.detectSessionInUrl ?? false,
      storageKey: 'pawconnect-recovery',
    },
    global: options.userToken
      ? { headers: { 'x-user-token': options.userToken } }
      : undefined,
  });
}
