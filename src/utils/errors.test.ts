import { describe, it, expect } from 'vitest';
import { errorKey, translateError } from './errors';
import en from '@/i18n/locales/en.json';
import si from '@/i18n/locales/si.json';
import ta from '@/i18n/locales/ta.json';

const get = (obj: unknown, key: string): unknown =>
  key.split('.').reduce<unknown>((o, part) => (o && typeof o === 'object' ? (o as Record<string, unknown>)[part] : undefined), obj);

describe('errorKey — server/Auth messages map to translation keys', () => {
  it.each([
    // exact messages raised by the database functions
    ['No account found with this number', 'errors.noAccount'],
    ['Invalid password', 'errors.invalidPassword'],
    ['Invalid current password', 'profile.email.wrongPassword'],
    ['Too many failed attempts. Please try again in 15 minutes.', 'errors.tooManyAttempts'],
    ['An account with this mobile number already exists', 'errors.mobileExists'],
    ['Password must be at least 6 characters', 'auth.errors.passwordLength'],
    ['Name too long (max 100 characters)', 'errors.nameTooLong'],
    ['Mobile number too long (max 20 characters)', 'errors.mobileTooLong'],
    ['This email is already linked to another account', 'errors.emailInUse'],
    ['Email is not verified yet', 'errors.emailNotVerified'],
    ['No account is linked to this email', 'errors.noLinkedAccount'],
    ['Reset link is invalid or has expired', 'auth.reset.invalidTitle'],
    ['Unauthorized', 'errors.sessionExpired'],
    // Supabase Auth
    ['Token has expired or is invalid', 'errors.codeInvalid'],
    ['For security purposes, you can only request this after 42 seconds.', 'errors.waitBeforeResend'],
    ['email rate limit exceeded', 'errors.rateLimit'],
    ['Signups not allowed for otp', 'errors.emailSignupOff'],
    ['Error sending recovery email', 'errors.emailSendFailed'],
    // network
    ['TypeError: Failed to fetch', 'errors.network'],
  ])('%s -> %s', (message, key) => {
    expect(errorKey(new Error(message))).toBe(key);
  });

  it('returns null for unknown messages', () => {
    expect(errorKey(new Error('relation "users" does not exist'))).toBeNull();
    expect(errorKey(undefined)).toBeNull();
  });

  it('every mapped key exists in English, Sinhala and Tamil', () => {
    const samples = [
      'No account found', 'Invalid password', 'Invalid current password', 'Too many failed attempts',
      'account with this mobile number already exists', 'Password must be at least 6', 'Name too long',
      'Mobile number too long', 'already linked to another account', 'Email is not verified',
      'No account is linked to this email', 'Reset link is invalid or has expired', 'Token has expired or is invalid',
      'only request this after', 'Signups not allowed', 'Error sending email', 'rate limit', 'Unauthorized',
      'Failed to fetch', 'timeout',
    ];
    const keys = [...new Set(samples.map((m) => errorKey(new Error(m))))];
    expect(keys).not.toContain(null);
    for (const key of [...keys, 'errors.generic', 'errors.registerFailed'] as string[]) {
      for (const [lang, dict] of Object.entries({ en, si, ta })) {
        expect(typeof get(dict, key), `${lang}: ${key}`).toBe('string');
      }
    }
  });
});

describe('translateError', () => {
  const t = (key: string) => `T(${key})`;

  it('translates known messages', () => {
    expect(translateError(new Error('Invalid password'), t)).toBe('T(errors.invalidPassword)');
  });

  it('never shows unknown raw server text — uses the fallback key instead', () => {
    expect(translateError(new Error('duplicate key value violates something'), t, 'auth.reset.saveFailed'))
      .toBe('T(auth.reset.saveFailed)');
    expect(translateError(new Error('weird'), t)).toBe('T(errors.generic)');
  });
});
