import { test, expect } from '@playwright/test';
import { setupSupabaseMocks, mockUser } from './mock-utils';

test.describe('Authentication Flow', () => {
  test.beforeEach(async ({ page }) => {
    await setupSupabaseMocks(page);
  });

  test('should login successfully with mobile number', async ({ page }) => {
    await page.goto('/login');
    
    // Wait for the login form
    await page.waitForSelector('#login-mobile', { timeout: 15000 });

    await page.fill('#login-mobile', '711234567');
    await page.fill('#login-password', 'password123');

    // Button text is "Log In" in English
    await page.click('button:has-text("Log In")');

    // Verify navigation to home or dashboard
    await page.waitForURL(url => url.pathname === '/', { timeout: 15000 });
    expect(page.url()).not.toContain('/login');
  });

  test('should register successfully', async ({ page }) => {
    await page.goto('/register');
    
    // Step 1: Language selection
    // English card has nativeLabel "English"
    await page.click('text=English');

    // Step 2: Details
    await page.waitForSelector('#register-name', { timeout: 15000 });
    await page.fill('#register-name', 'Playwright Tester');
    await page.fill('#register-mobile', '711234567');
    await page.fill('#register-password', 'password123');

    // Submit button says "Create Account"
    await page.click('button:has-text("Create Account")');

    await page.waitForURL(url => url.pathname === '/', { timeout: 15000 });
    expect(page.url()).not.toContain('/register');
  });
});

// ---------------------------------------------------------------------------
// Email password reset (Supabase Auth is mocked — no emails are sent)
// ---------------------------------------------------------------------------

/** A structurally valid (unsigned) JWT, enough for supabase-js in the browser */
function fakeJwt(claims: Record<string, unknown>) {
  const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(claims)}.signature`;
}

const authUser = {
  id: '00000000-0000-4000-8000-000000000001',
  aud: 'authenticated',
  role: 'authenticated',
  email: 'kamal@example.com',
  email_confirmed_at: new Date().toISOString(),
  app_metadata: { provider: 'email' },
  user_metadata: {},
  created_at: new Date().toISOString(),
};

function recoverySession() {
  const now = Math.floor(Date.now() / 1000);
  const access_token = fakeJwt({ sub: authUser.id, role: 'authenticated', exp: now + 3600, iat: now, amr: [{ method: 'otp', timestamp: now }] });
  return { access_token, refresh_token: 'fake-refresh', expires_in: 3600, expires_at: now + 3600, token_type: 'bearer', user: authUser };
}

test.describe('Email password reset', () => {
  test.beforeEach(async ({ page }) => {
    await setupSupabaseMocks(page);
    await page.route('**/auth/v1/user*', route =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(authUser) }));
    await page.route('**/auth/v1/logout*', route => route.fulfill({ status: 204, body: '' }));
  });

  test('sends a reset link from the login page', async ({ page }) => {
    let recoverUrl = '';
    let recoverBody = '';
    await page.route('**/auth/v1/recover*', async route => {
      recoverUrl = route.request().url();
      recoverBody = route.request().postData() || '';
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    });

    await page.goto('/login');
    await page.click('text=Forgot Password?');
    await page.fill('#forgot-email', 'Kamal@Example.com');
    await page.click('button:has-text("Send reset link")');

    await expect(page.getByRole('status')).toContainText('a reset link is on its way');
    expect(JSON.parse(recoverBody).email).toBe('kamal@example.com');
    expect(decodeURIComponent(recoverUrl)).toContain('/reset-password');
    await expect(page.locator('button:has-text("Resend in")')).toBeDisabled();
  });

  test('sets a new password from a reset link and logs in', async ({ page }) => {
    const s = recoverySession();
    const hash = new URLSearchParams({
      access_token: s.access_token, refresh_token: s.refresh_token, expires_in: '3600',
      expires_at: String(s.expires_at), token_type: 'bearer', type: 'recovery',
    }).toString();

    let resetBody = '';
    await page.route('**/rest/v1/rpc/complete_password_reset*', async route => {
      resetBody = route.request().postData() || '';
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([mockUser]) });
    });

    await page.goto(`/reset-password#${hash}`);
    await page.fill('#reset-new-password', 'newpass123');
    await page.fill('#reset-confirm-password', 'newpass123');
    await page.click('button:has-text("Save new password")');

    await page.waitForURL(url => url.pathname === '/', { timeout: 15000 });
    expect(JSON.parse(resetBody)).toEqual({ p_new_password: 'newpass123' });
    const stored = await page.evaluate(() => localStorage.getItem('PawConnect_user'));
    expect(JSON.parse(stored || '{}').userToken).toBe(mockUser.user_token);
  });
});
