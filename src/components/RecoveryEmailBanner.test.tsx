import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import RecoveryEmailBanner, { RECOVERY_PROMPT_SNOOZE_DAYS } from './RecoveryEmailBanner';
import * as UserContext from '@/contexts/UserContext';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const user = { id: 'u1', name: 'Kamal', mobile: '94771234567', countryCode: '+94', language: 'en', userToken: 'tok' };
const KEY = 'PawConnect_recoveryPromptDismissed_u1';

function setup(recoveryEmail: string | null | undefined, opts: { loggedIn?: boolean; path?: string } = {}) {
  const { loggedIn = true, path = '/' } = opts;
  vi.spyOn(UserContext, 'useUser').mockReturnValue({
    user: loggedIn ? user : null,
    recoveryEmail,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } as any);
  return render(
    <MemoryRouter initialEntries={[path]}>
      <RecoveryEmailBanner />
    </MemoryRouter>,
  );
}

describe('RecoveryEmailBanner', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('asks logged-in users without a recovery email to add one', () => {
    setup(null);
    expect(screen.getByText('recoveryPrompt.title')).toBeInTheDocument();
    expect(screen.getByText('recoveryPrompt.action').closest('a')).toHaveAttribute('href', '/profile?addEmail=1');
  });

  it('stays hidden when the user already has a recovery email', () => {
    setup('kamal@gmail.com');
    expect(screen.queryByText('recoveryPrompt.title')).not.toBeInTheDocument();
  });

  it('stays hidden while unknown (loading, offline, or DB not migrated)', () => {
    setup(undefined);
    expect(screen.queryByText('recoveryPrompt.title')).not.toBeInTheDocument();
  });

  it('stays hidden for logged-out visitors', () => {
    setup(null, { loggedIn: false });
    expect(screen.queryByText('recoveryPrompt.title')).not.toBeInTheDocument();
  });

  it('stays hidden on the Profile page, which has the card itself', () => {
    setup(null, { path: '/profile' });
    expect(screen.queryByText('recoveryPrompt.title')).not.toBeInTheDocument();
  });

  it('"Not now" hides it and remembers the choice', () => {
    setup(null);
    fireEvent.click(screen.getByLabelText('recoveryPrompt.dismiss'));

    expect(screen.queryByText('recoveryPrompt.title')).not.toBeInTheDocument();
    expect(Number(localStorage.getItem(KEY))).toBeGreaterThan(0);
  });

  it('stays hidden during the snooze period', () => {
    localStorage.setItem(KEY, String(Date.now() - 2 * 24 * 60 * 60 * 1000));
    setup(null);
    expect(screen.queryByText('recoveryPrompt.title')).not.toBeInTheDocument();
  });

  it('comes back after the snooze period', () => {
    localStorage.setItem(KEY, String(Date.now() - (RECOVERY_PROMPT_SNOOZE_DAYS + 1) * 24 * 60 * 60 * 1000));
    setup(null);
    expect(screen.getByText('recoveryPrompt.title')).toBeInTheDocument();
  });
});
