import { createContext, useContext, useState, ReactNode, useCallback, useEffect } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
// supabase-js (~45 KB gzip) is imported on demand so it isn't part of the app's entry chunk.
const loadSupabase = () => import('@/utils/supabase');
import { normalizeEmail } from '@/utils/recovery';

export interface UserData {
  id: string;
  name: string;
  mobile: string;
  countryCode: string;
  language: 'en' | 'si' | 'ta';
  /** Server-generated secret token for ownership verification. Never share publicly. */
  userToken: string;
}

interface UserContextType {
  user: UserData | null;
  setUser: (user: UserData | null) => void;
  isRegistered: boolean;
  clearUser: () => void;
  registerUser: (data: Omit<UserData, 'id' | 'userToken'> & { password: string }) => Promise<UserData>;
  loginByMobile: (mobile: string, password: string) => Promise<UserData>;
  updateUser: (updates: Partial<Pick<UserData, 'name' | 'mobile' | 'countryCode' | 'language'>>) => Promise<UserData>;
  deleteAccount: () => Promise<void>;
  updatePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  /**
   * Verified recovery email of the logged-in account.
   * undefined = not known (loading, logged out, or the server can't tell);
   * null = confirmed that no recovery email is linked.
   */
  recoveryEmail: string | null | undefined;
  /** Check the current password (counts towards the login lockout). */
  verifyCurrentPassword: (password: string) => Promise<boolean>;
  /** Verify the emailed code and link that email to this account. Returns the saved email. */
  linkRecoveryEmail: (email: string, code: string, currentPassword: string) => Promise<string>;
  unlinkRecoveryEmail: () => Promise<void>;
  /**
   * Set a new password using the session from a reset link/code
   * (held by `recoveryClient`), then log in with the rotated token.
   */
  completePasswordReset: (newPassword: string, recoveryClient: SupabaseClient) => Promise<UserData>;
}

/** Row returned by secure_login / secure_register / complete_password_reset */
interface AuthRow {
  id: string;
  name: string;
  mobile: string;
  country_code: string;
  language: UserData['language'];
  user_token: string;
}

function rowToUser(row: AuthRow): UserData {
  return {
    id: row.id,
    name: row.name,
    mobile: row.mobile,
    countryCode: row.country_code,
    language: row.language,
    userToken: row.user_token,
  };
}

const UserContext = createContext<UserContextType | undefined>(undefined);

const STORAGE_KEY = 'PawConnect_user';

function getStoredUser(): UserData | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<UserData | null>(getStoredUser);

  const setUser = useCallback((userData: UserData | null) => {
    setUserState(userData);
    if (userData) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(userData));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  const clearUser = useCallback(() => {
    setUserState(null);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  // On app load, make sure the stored token is still valid (it is rotated on
  // password change). Only log out when the server confirms no match — never
  // on network errors.
  const storedToken = user?.userToken;
  useEffect(() => {
    if (!storedToken) return;
    let cancelled = false;
    loadSupabase()
      .then(({ createSecureClient }) => createSecureClient(storedToken).rpc('get_my_profile'))
      .then(({ data, error }) => {
        if (!cancelled && !error && Array.isArray(data) && data.length === 0) {
          clearUser();
        }
      });
    return () => { cancelled = true; };
  }, [storedToken, clearUser]);

  // Recovery email of the logged-in account (used by the Profile card and the
  // "add a recovery email" banner). Re-read whenever the token changes.
  const [recoveryEmail, setRecoveryEmail] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    setRecoveryEmail(undefined);
    if (!storedToken) return;
    let cancelled = false;
    loadSupabase()
      .then(({ createSecureClient }) => createSecureClient(storedToken).rpc('get_my_recovery_email'))
      .then(({ data, error }) => {
        // On error (offline, or the DB migration isn't applied yet) stay "unknown"
        if (cancelled || error) return;
        setRecoveryEmail(typeof data === 'string' && data ? data : null);
      });
    return () => { cancelled = true; };
  }, [storedToken]);

  /**
   * Register a new user or return existing user if mobile already exists.
   * Uses the secure_register database function to prevent user_token leakage.
   */
  const registerUser = useCallback(async (data: Omit<UserData, 'id' | 'userToken'> & { password: string }): Promise<UserData> => {
    const cleanMobile = data.mobile.replace(/\s/g, '');

    const { supabase } = await loadSupabase();
    const { data: result, error } = await supabase
      .rpc('secure_register', {
        p_name: data.name,
        p_mobile: cleanMobile,
        p_password: data.password,
        p_country_code: data.countryCode,
        p_language: data.language,
      });

    if (error) throw new Error(error.message || 'Registration failed');
    if (!result || result.length === 0) throw new Error('Registration failed — no data returned');

    const userData = rowToUser(result[0]);
    setUser(userData);
    return userData;
  }, [setUser]);

  /**
   * Login by mobile number using the secure_login database function.
   * The function runs as SECURITY DEFINER so it can read the hidden user_token column.
   */
  const loginByMobile = useCallback(async (mobile: string, password: string): Promise<UserData> => {
    const cleanMobile = mobile.replace(/\s/g, '');

    const { supabase } = await loadSupabase();
    const { data: result, error } = await supabase
      .rpc('secure_login', { p_mobile: cleanMobile, p_password: password });

    if (error) throw new Error(error.message || 'Failed to look up user');
    // A wrong password returns no rows (so the server can count failed attempts)
    if (!result || result.length === 0) throw new Error('Invalid password');

    const userData = rowToUser(result[0]);
    setUser(userData);
    return userData;
  }, [setUser]);

  /**
   * Update user profile (name, mobile, language, countryCode).
   * Uses secure client with x-user-token header for RLS verification.
   */
  const updateUser = useCallback(async (
    updates: Partial<Pick<UserData, 'name' | 'mobile' | 'countryCode' | 'language'>>
  ): Promise<UserData> => {
    if (!user) throw new Error('Not logged in');

    const { createSecureClient } = await loadSupabase();
    const secureClient = createSecureClient(user.userToken);

    // Build DB-compatible update object
    const dbUpdates: Record<string, string> = {};
    if (updates.name !== undefined) dbUpdates.name = updates.name;
    if (updates.mobile !== undefined) dbUpdates.mobile = updates.mobile.replace(/\s/g, '');
    if (updates.countryCode !== undefined) dbUpdates.country_code = updates.countryCode;
    if (updates.language !== undefined) dbUpdates.language = updates.language;

    const { error } = await secureClient
      .from('users')
      .update(dbUpdates)
      .eq('id', user.id);

    if (error) throw new Error(error.message || 'Failed to update profile');

    // Since we restricted SELECT on 'mobile' column for privacy, we don't use .select() here.
    // We already have the new values in memory, so we update the local state.
    const updatedUser: UserData = {
      ...user,
      ...updates,
      mobile: updates.mobile ? updates.mobile.replace(/\s/g, '') : user.mobile,
    };
    setUser(updatedUser);
    return updatedUser;
  }, [user, setUser]);

  /**
   * Delete the user's account and all their animal listings (cascade).
   * Uses secure client with x-user-token for RLS verification.
   */
  const deleteAccount = useCallback(async (): Promise<void> => {
    if (!user) throw new Error('Not logged in');

    const { createSecureClient } = await loadSupabase();
    const secureClient = createSecureClient(user.userToken);

    const { error } = await secureClient
      .from('users')
      .delete()
      .eq('id', user.id);

    if (error) throw new Error(error.message || 'Failed to delete account');

    // Clear local state
    clearUser();
  }, [user, clearUser]);

  /**
   * Update the user's password securely.
   */
  const updatePassword = useCallback(async (currentPassword: string, newPassword: string): Promise<void> => {
    if (!user) throw new Error('Not logged in');

    const { createSecureClient } = await loadSupabase();
    const secureClient = createSecureClient(user.userToken);

    const { data: newToken, error } = await secureClient
      .rpc('update_password', {
        p_user_id: user.id,
        p_current_password: currentPassword,
        p_new_password: newPassword,
      });

    if (error) throw new Error(error.message || 'Failed to update password');

    // The server rotates user_token on password change — keep the new one
    if (typeof newToken === 'string' && newToken) {
      setUser({ ...user, userToken: newToken });
    }
  }, [user, setUser]);

  /**
   * Checks the password before an email code is sent, so a typo doesn't
   * waste the code. Uses secure_login, so wrong guesses hit the same
   * 5-attempt lockout as the login page. The server checks it again when linking.
   */
  const verifyCurrentPassword = useCallback(async (password: string): Promise<boolean> => {
    if (!user) throw new Error('Not logged in');

    const { supabase } = await loadSupabase();
    const { data, error } = await supabase.rpc('secure_login', { p_mobile: user.mobile, p_password: password });
    if (error) throw new Error(error.message || 'Failed to check password');
    return Array.isArray(data) && data.length > 0;
  }, [user]);

  /**
   * Verifies the code on a short-lived Auth client, then calls
   * link_recovery_email on the SAME client so the request carries both the
   * Auth JWT (proves the email) and x-user-token (proves the account).
   * The current password is required so a logged-in device alone can't
   * be used to take over the account through a new recovery email.
   */
  const linkRecoveryEmail = useCallback(async (email: string, code: string, currentPassword: string): Promise<string> => {
    if (!user) throw new Error('Not logged in');

    const { createRecoveryClient } = await loadSupabase();
    const client = createRecoveryClient({ userToken: user.userToken });
    const { error: verifyError } = await client.auth.verifyOtp({
      email: normalizeEmail(email),
      token: code,
      type: 'email',
    });
    if (verifyError) throw new Error(verifyError.message);

    try {
      const { data, error } = await client.rpc('link_recovery_email', { p_current_password: currentPassword });
      if (error) throw new Error(error.message || 'Failed to save recovery email');
      // NULL = wrong current password (the server counts it towards the lockout)
      if (typeof data !== 'string' || !data) throw new Error('Invalid current password');
      setRecoveryEmail(data);
      return data;
    } finally {
      // The Auth session was only needed to prove the email
      await client.auth.signOut().catch(() => undefined);
    }
  }, [user]);

  const unlinkRecoveryEmail = useCallback(async (): Promise<void> => {
    if (!user) throw new Error('Not logged in');

    const { createSecureClient } = await loadSupabase();
    const { error } = await createSecureClient(user.userToken).rpc('unlink_recovery_email');
    if (error) throw new Error(error.message || 'Failed to remove recovery email');
    setRecoveryEmail(null);
  }, [user]);

  const completePasswordReset = useCallback(async (
    newPassword: string,
    recoveryClient: SupabaseClient,
  ): Promise<UserData> => {
    const { data: result, error } = await recoveryClient.rpc('complete_password_reset', {
      p_new_password: newPassword,
    });
    if (error) throw new Error(error.message || 'Failed to reset password');
    if (!result || result.length === 0) throw new Error('Failed to reset password');

    // The reset session is single-purpose; end it
    await recoveryClient.auth.signOut().catch(() => undefined);

    const userData = rowToUser(result[0]);
    setUser(userData);
    return userData;
  }, [setUser]);

  return (
    <UserContext.Provider value={{
      user,
      setUser,
      isRegistered: !!user,
      clearUser,
      registerUser,
      loginByMobile,
      updateUser,
      deleteAccount,
      updatePassword,
      recoveryEmail,
      verifyCurrentPassword,
      linkRecoveryEmail,
      unlinkRecoveryEmail,
      completePasswordReset,
    }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
}
