import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ResetPassword from './ResetPassword';
import * as UserContext from '@/contexts/UserContext';
import { createRecoveryClient } from '@/utils/supabase';

const { mockClient } = vi.hoisted(() => ({
  mockClient: {
    auth: {
      getSession: vi.fn(),
      verifyOtp: vi.fn(),
      signOut: vi.fn(),
    },
    rpc: vi.fn(),
  },
}));

vi.mock('@/utils/supabase', () => ({
  createRecoveryClient: vi.fn(() => mockClient),
}));

const { i18nMock } = vi.hoisted(() => ({
  i18nMock: { t: (key: string) => key, i18n: { language: 'en', changeLanguage: () => undefined } },
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => i18nMock,
}));

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

vi.mock('framer-motion', async () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const strip = ({ children, initial, animate, exit, transition, whileHover, whileTap, ...props }: any) => ({ children, props });
  return {
    AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
    motion: {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      div: (p: any) => { const { children, props } = strip(p); return <div {...props}>{children}</div>; },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      p: (p: any) => { const { children, props } = strip(p); return <p {...props}>{children}</p>; },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      button: (p: any) => { const { children, props } = strip(p); return <button {...props}>{children}</button>; },
    },
  };
});

const completePasswordReset = vi.fn();

function renderAt(hash: string) {
  window.history.replaceState(null, '', `/reset-password${hash}`);
  return render(
    <MemoryRouter initialEntries={['/reset-password']}>
      <Routes>
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/" element={<div>Home page</div>} />
        <Route path="/login" element={<div>Login page</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

const typePasswords = (a: string, b: string) => {
  fireEvent.change(screen.getByLabelText('auth.reset.newPassword'), { target: { value: a } });
  fireEvent.change(screen.getByLabelText('auth.reset.confirmPassword'), { target: { value: b } });
  fireEvent.click(screen.getByText('auth.reset.save'));
};

describe('ResetPassword', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn(UserContext, 'useUser').mockReturnValue({ completePasswordReset } as any);
  });

  it('shows the new-password form when the link carries a valid session', async () => {
    mockClient.auth.getSession.mockResolvedValue({ data: { session: { access_token: 'x' } } });
    renderAt('#access_token=abc&type=recovery');

    expect(await screen.findByLabelText('auth.reset.newPassword')).toBeInTheDocument();
    expect(createRecoveryClient).toHaveBeenCalledWith({ detectSessionInUrl: true });
  });

  it('rejects mismatched and too-short passwords without calling the server', async () => {
    mockClient.auth.getSession.mockResolvedValue({ data: { session: { access_token: 'x' } } });
    renderAt('#access_token=abc&type=recovery');
    await screen.findByLabelText('auth.reset.newPassword');

    typePasswords('abc', 'abc');
    expect(screen.getByRole('alert')).toHaveTextContent('auth.errors.passwordLength');

    typePasswords('secret123', 'secret124');
    expect(screen.getByRole('alert')).toHaveTextContent('auth.reset.mismatch');

    expect(completePasswordReset).not.toHaveBeenCalled();
  });

  it('saves the new password with the recovery session and goes home', async () => {
    mockClient.auth.getSession.mockResolvedValue({ data: { session: { access_token: 'x' } } });
    completePasswordReset.mockResolvedValue({ id: 'u1' });
    renderAt('#access_token=abc&type=recovery');
    await screen.findByLabelText('auth.reset.newPassword');

    typePasswords('secret123', 'secret123');

    await waitFor(() => expect(completePasswordReset).toHaveBeenCalledWith('secret123', mockClient));
    expect(await screen.findByText('Home page')).toBeInTheDocument();
  });

  it('shows the invalid state when the session has expired on the server', async () => {
    mockClient.auth.getSession.mockResolvedValue({ data: { session: { access_token: 'x' } } });
    completePasswordReset.mockRejectedValue(new Error('Reset link is invalid or has expired'));
    renderAt('#access_token=abc&type=recovery');
    await screen.findByLabelText('auth.reset.newPassword');

    typePasswords('secret123', 'secret123');

    expect(await screen.findByText('auth.reset.invalidTitle')).toBeInTheDocument();
  });

  it('shows the invalid state when no session could be read from the link', async () => {
    mockClient.auth.getSession.mockResolvedValue({ data: { session: null } });
    renderAt('#access_token=bad&type=recovery');

    expect(await screen.findByText('auth.reset.invalidTitle')).toBeInTheDocument();
  });

  it('shows the invalid state for an expired link', async () => {
    renderAt('#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired');

    expect(await screen.findByText('auth.reset.invalidTitle')).toBeInTheDocument();
    expect(window.location.hash).toBe('');
  });

  it('lets the user switch from an expired link to entering the code', async () => {
    renderAt('#error=access_denied&error_code=otp_expired');
    fireEvent.click(await screen.findByText('auth.reset.haveCode'));

    expect(screen.getByText('auth.reset.codeTitle')).toBeInTheDocument();
  });

  it('verifies an emailed code (fallback) and then shows the form', async () => {
    mockClient.auth.verifyOtp.mockResolvedValue({ data: {}, error: null });
    renderAt('');

    expect(await screen.findByText('auth.reset.codeTitle')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('auth.reset.email'), { target: { value: ' Kamal@Gmail.com ' } });
    fireEvent.change(screen.getByLabelText('auth.reset.code'), { target: { value: '123 456' } });
    fireEvent.click(screen.getByText('auth.reset.verify'));

    await waitFor(() => expect(mockClient.auth.verifyOtp).toHaveBeenCalledWith({
      email: 'kamal@gmail.com',
      token: '123456',
      type: 'recovery',
    }));
    expect(await screen.findByLabelText('auth.reset.newPassword')).toBeInTheDocument();
  });

  it('shows an error for a wrong code', async () => {
    mockClient.auth.verifyOtp.mockResolvedValue({ data: {}, error: { message: 'Token has expired or is invalid' } });
    renderAt('');

    await screen.findByText('auth.reset.codeTitle');
    fireEvent.change(screen.getByLabelText('auth.reset.email'), { target: { value: 'kamal@gmail.com' } });
    fireEvent.change(screen.getByLabelText('auth.reset.code'), { target: { value: '000000' } });
    fireEvent.click(screen.getByText('auth.reset.verify'));

    expect(await screen.findByRole('alert')).toHaveTextContent('errors.codeInvalid');
  });
});
