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

  test('a reset link that lands on the home page is forwarded to /reset-password', async ({ page }) => {
    const s = recoverySession();
    await page.goto(`/#access_token=${s.access_token}&refresh_token=x&expires_in=3600&expires_at=${s.expires_at}&token_type=bearer&type=recovery`);
    await page.waitForURL(url => url.pathname === '/reset-password', { timeout: 15000 });
    await expect(page.locator('#reset-new-password')).toBeVisible();
  });

  test('an expired link offers a new link or the code', async ({ page }) => {
    await page.goto('/reset-password#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired');
    await expect(page.getByText('Link invalid or expired')).toBeVisible();

    await page.click('text=Have a code from the email?');
    await expect(page.getByText('Enter your reset code')).toBeVisible();
  });

  test('the emailed code works when the link cannot be used', async ({ page }) => {
    let verifyBody = '';
    await page.route('**/auth/v1/verify*', async route => {
      verifyBody = route.request().postData() || '';
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(recoverySession()) });
    });

    await page.goto('/reset-password');
    await page.fill('#reset-email', 'kamal@example.com');
    await page.fill('#reset-code', '123456');
    await page.click('button:has-text("Verify code")');

    await expect(page.locator('#reset-new-password')).toBeVisible();
    expect(JSON.parse(verifyBody)).toMatchObject({ email: 'kamal@example.com', token: '123456', type: 'recovery' });
  });
});

// ---------------------------------------------------------------------------
// Recovery email: optional at sign-up + banner for accounts without one
// ---------------------------------------------------------------------------
test.describe('Recovery email onboarding', () => {
  test.beforeEach(async ({ page }) => {
    await setupSupabaseMocks(page);
    await page.route('**/auth/v1/user*', route =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(authUser) }));
    await page.route('**/auth/v1/logout*', route => route.fulfill({ status: 204, body: '' }));
  });

  test('sign-up with an optional email verifies and links it', async ({ page }) => {
    let otpBody = '';
    let linkBody = '';
    await page.route('**/auth/v1/otp*', async route => {
      otpBody = route.request().postData() || '';
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    });
    await page.route('**/auth/v1/verify*', route =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(recoverySession()) }));
    await page.route('**/rest/v1/rpc/link_recovery_email*', async route => {
      linkBody = route.request().postData() || '';
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify('kamal@example.com') });
    });

    await page.goto('/register');
    await page.click('text=English');
    await page.fill('#register-name', 'Playwright Tester');
    await page.fill('#register-mobile', '711234567');
    await page.fill('#register-password', 'password123');
    await page.fill('#register-email', 'kamal@example.com');
    await page.click('button:has-text("Create Account")');

    await expect(page.getByText('Verify your email')).toBeVisible();
    expect(JSON.parse(otpBody)).toMatchObject({ email: 'kamal@example.com', create_user: true });

    await page.fill('#register-email-code', '123456');
    await page.click('button:has-text("Verify email")');

    await page.waitForURL(url => url.pathname === '/', { timeout: 15000 });
    expect(JSON.parse(linkBody)).toEqual({ p_current_password: 'password123' });
  });

  test('sign-up can skip the email step', async ({ page }) => {
    await page.route('**/auth/v1/otp*', route => route.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));

    await page.goto('/register');
    await page.click('text=English');
    await page.fill('#register-name', 'Playwright Tester');
    await page.fill('#register-mobile', '711234567');
    await page.fill('#register-password', 'password123');
    await page.fill('#register-email', 'kamal@example.com');
    await page.click('button:has-text("Create Account")');

    await page.click('text=Skip for now');
    await page.waitForURL(url => url.pathname === '/', { timeout: 15000 });
  });

  test('logged-in users without a recovery email see the banner and can add one', async ({ page }) => {
    await page.route('**/rest/v1/rpc/get_my_recovery_email*', route =>
      route.fulfill({ status: 200, contentType: 'application/json', body: 'null' }));
    await page.goto('/');
    await page.evaluate((u) => localStorage.setItem('PawConnect_user', JSON.stringify({
      id: u.id, name: u.name, mobile: u.mobile, countryCode: u.country_code, language: 'en', userToken: u.user_token,
    })), mockUser);
    await page.goto('/animals');

    const banner = page.getByRole('region', { name: 'Add a recovery email.' });
    await expect(banner).toBeVisible();
    await banner.getByRole('link', { name: 'Add email' }).click();

    await page.waitForURL(url => url.pathname === '/profile', { timeout: 15000 });
    await expect(page.getByPlaceholder('you@example.com')).toBeVisible();
    await expect(page.getByRole('region', { name: 'Add a recovery email.' })).toHaveCount(0);
  });

  test('"Not now" hides the banner', async ({ page }) => {
    await page.route('**/rest/v1/rpc/get_my_recovery_email*', route =>
      route.fulfill({ status: 200, contentType: 'application/json', body: 'null' }));
    await page.goto('/');
    await page.evaluate((u) => localStorage.setItem('PawConnect_user', JSON.stringify({
      id: u.id, name: u.name, mobile: u.mobile, countryCode: u.country_code, language: 'en', userToken: u.user_token,
    })), mockUser);
    await page.reload();

    const banner = page.getByRole('region', { name: 'Add a recovery email.' });
    await expect(banner).toBeVisible();
    await banner.getByRole('button', { name: 'Not now' }).click();
    await expect(banner).toHaveCount(0);

    await page.reload();
    await expect(page.getByRole('region', { name: 'Add a recovery email.' })).toHaveCount(0);
  });
});

// ---------------------------------------------------------------------------
// Login / registration in the selected language
// ---------------------------------------------------------------------------
test.describe('Auth pages follow the selected language', () => {
  test.beforeEach(async ({ page }) => {
    await setupSupabaseMocks(page);
  });

  test('login page language switcher + server errors are translated', async ({ page }) => {
    // Wrong password: secure_login returns no rows
    await page.route('**/rest/v1/rpc/secure_login*', route =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));

    await page.goto('/login?lang=en');
    // Language switcher (shows the current language's own name)
    await page.locator('button[aria-haspopup="true"]:visible').click();
    await page.click('text=සිංහල');

    await expect(page.locator('html')).toHaveAttribute('lang', 'si');
    await page.fill('#login-mobile', '711234567');
    await page.fill('#login-password', 'wrongpass');
    await page.locator('.rf-submit-btn').click();

    // Sinhala "Incorrect password" shown under the password field, not raw English
    await expect(page.locator('.rf-error')).toHaveText('මුරපදය වැරදියි. කරුණාකර නැවත උත්සාහ කරන්න.');
    await expect(page.getByText('Invalid password')).toHaveCount(0);

    // Switching language afterwards re-translates the error that is already shown
    await page.locator('button[aria-haspopup="true"]:visible').click();
    await page.click('text=தமிழ்');
    await expect(page.locator('.rf-error')).toHaveText('கடவுச்சொல் தவறானது. மீண்டும் முயற்சிக்கவும்.');
  });

  test('registration server errors are translated (Tamil)', async ({ page }) => {
    await page.route('**/rest/v1/rpc/secure_register*', route =>
      route.fulfill({ status: 400, contentType: 'application/json',
        body: JSON.stringify({ code: 'P0001', message: 'An account with this mobile number already exists' }) }));

    await page.goto('/register');
    await page.click('text=தமிழ்');
    await page.fill('#register-name', 'Tester');
    await page.fill('#register-mobile', '711234567');
    await page.fill('#register-password', 'password123');
    await page.locator('.rf-submit-btn').click();

    await expect(page.locator('.rf-error').first()).toHaveText('இந்த கைபேசி எண்ணுடன் ஏற்கனவே ஒரு கணக்கு உள்ளது. உள்நுழையவும்.');
  });
});
