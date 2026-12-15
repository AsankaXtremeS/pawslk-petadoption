// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';

const { mockClient } = vi.hoisted(() => ({
  mockClient: {
    auth: {
      resetPasswordForEmail: vi.fn(),
      signInWithOtp: vi.fn(),
    },
  },
}));

vi.mock('@/utils/supabase', () => ({
  createRecoveryClient: vi.fn(() => mockClient),
}));

import {
  cleanOtpCode,
  isValidEmail,
  isValidOtpCode,
  maskEmail,
  normalizeEmail,
  parseRecoveryHash,
  requestPasswordReset,
  sendRecoveryEmailCode,
  RESET_PASSWORD_PATH,
} from './recovery';

describe('email helpers', () => {
  it('normalizes emails', () => {
    expect(normalizeEmail('  Kamal.Perera@Gmail.COM ')).toBe('kamal.perera@gmail.com');
  });

  it.each([
    'kamal@gmail.com',
    ' Kamal@Gmail.com ',
    'kamal.perera@gmail.com',
    'kamal.perera+pets@mail.co.uk',
    'k_perera-99@sub.domain.lk',
    "o'brien@example.org",
    'kamal@my-shop.lk',
  ])('accepts a valid email: %s', (email) => {
    expect(isValidEmail(email)).toBe(true);
  });

  it.each([
    '',
    'kamal',
    'kamal@',
    '@gmail.com',
    'kamal@gmail',
    'kamal@gmail.c',
    'kamal gmail.com',
    'kamal @gmail.com',
    'kamal@@gmail.com',
    'kamal@gmail..com',
    '.kamal@gmail.com',
    'kamal.@gmail.com',
    'ka..mal@gmail.com',
    'kamal@-gmail.com',
    'kamal@gmail-.com',
    'ka,mal@gmail.com',
    'kamal@gmail.com.',
    'kamal@gmail.c0m',
    'kamal@gmail.com/x',
    `${'a'.repeat(65)}@gmail.com`,
  ])('rejects an invalid email: %s', (email) => {
    expect(isValidEmail(email)).toBe(false);
  });

  it('masks emails', () => {
    expect(maskEmail('kamal.perera@gmail.com')).toBe('ka***@gmail.com');
    expect(maskEmail('ab@x.lk')).toBe('a***@x.lk');
    expect(maskEmail('not-an-email')).toBe('not-an-email');
  });
});

describe('OTP code helpers', () => {
  it('keeps digits only, max 10', () => {
    expect(cleanOtpCode(' 12 34-56 ')).toBe('123456');
    expect(cleanOtpCode('123456789012')).toBe('1234567890');
  });

  it('accepts 6-10 digit codes', () => {
    expect(isValidOtpCode('123456')).toBe(true);
    expect(isValidOtpCode('12345678')).toBe(true);
    expect(isValidOtpCode('12345')).toBe(false);
    expect(isValidOtpCode('12345a')).toBe(false);
  });
});

describe('parseRecoveryHash', () => {
  it('detects a session from a reset link', () => {
    expect(parseRecoveryHash('#access_token=abc&refresh_token=x&type=recovery')).toEqual({ hasSession: true, error: null });
  });

  it('detects an expired link', () => {
    const result = parseRecoveryHash('#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired');
    expect(result.hasSession).toBe(false);
    expect(result.error).toBe('Email link is invalid or has expired');
  });

  it('handles an empty hash', () => {
    expect(parseRecoveryHash('')).toEqual({ hasSession: false, error: null });
  });
});

describe('Supabase Auth calls', () => {
  beforeEach(() => vi.clearAllMocks());

  it('requests a reset link that returns to /reset-password', async () => {
    mockClient.auth.resetPasswordForEmail.mockResolvedValue({ data: {}, error: null });
    await requestPasswordReset(' Kamal@Gmail.com ');
    expect(mockClient.auth.resetPasswordForEmail).toHaveBeenCalledWith('kamal@gmail.com', {
      redirectTo: `${window.location.origin}${RESET_PASSWORD_PATH}`,
    });
  });

  it('throws when Supabase returns an error', async () => {
    mockClient.auth.resetPasswordForEmail.mockResolvedValue({ data: null, error: { message: 'email rate limit exceeded' } });
    await expect(requestPasswordReset('kamal@gmail.com')).rejects.toThrow('email rate limit exceeded');
  });

  it('sends a verification code and allows creating the Auth identity', async () => {
    mockClient.auth.signInWithOtp.mockResolvedValue({ data: {}, error: null });
    await sendRecoveryEmailCode('Kamal@Gmail.com');
    expect(mockClient.auth.signInWithOtp).toHaveBeenCalledWith({
      email: 'kamal@gmail.com',
      options: { shouldCreateUser: true },
    });
  });
});
