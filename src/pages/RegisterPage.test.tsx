import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { toast } from 'sonner';
import RegisterPage from './RegisterPage';
import * as UserContext from '@/contexts/UserContext';
import { sendRecoveryEmailCode } from '@/utils/recovery';

vi.mock('@/utils/recovery', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/utils/recovery')>()),
  sendRecoveryEmailCode: vi.fn(),
}));

vi.mock('@/utils/supabase', () => ({
  createRecoveryClient: vi.fn(),
}));

// Stable objects, like the real i18next instance (the page's effects depend on them)
const { i18nMock } = vi.hoisted(() => ({
  i18nMock: {
    t: (key: string) => key,
    i18n: { language: 'en', changeLanguage: () => undefined },
  },
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => i18nMock,
  Trans: () => null,
}));

vi.mock('sonner', () => {
  const toast = Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn(), info: vi.fn() });
  return { toast };
});

vi.mock('framer-motion', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const clean = ({ initial, animate, exit, transition, whileHover, whileTap, variants, custom, ...rest }: any) => rest;
  return {
    AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
    motion: {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      div: ({ children, ...p }: any) => <div {...clean(p)}>{children}</div>,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      p: ({ children, ...p }: any) => <p {...clean(p)}>{children}</p>,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      button: ({ children, ...p }: any) => <button {...clean(p)}>{children}</button>,
    },
  };
});

const registerUser = vi.fn();
const linkRecoveryEmail = vi.fn();

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/register?lang=en']}>
      <Routes>
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/" element={<div>Home page</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

function fillDetails(email = '') {
  fireEvent.change(screen.getByLabelText('auth.name'), { target: { value: 'Kamal Perera' } });
  fireEvent.change(screen.getByLabelText('auth.mobile'), { target: { value: '771234567' } });
  fireEvent.change(screen.getByLabelText('auth.password'), { target: { value: 'secret123' } });
  if (email) fireEvent.change(screen.getByLabelText('auth.emailOptional'), { target: { value: email } });
  fireEvent.click(screen.getByText('auth.createAccount'));
}

describe('RegisterPage — optional recovery email', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(UserContext, 'useUser').mockReturnValue({
      registerUser,
      linkRecoveryEmail,
      isRegistered: false,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any);
    registerUser.mockResolvedValue({ id: 'u1' });
  });

  it('registers without email exactly as before', async () => {
    renderPage();
    fillDetails();

    await waitFor(() => expect(registerUser).toHaveBeenCalled());
    expect(sendRecoveryEmailCode).not.toHaveBeenCalled();
    expect(await screen.findByText('Home page')).toBeInTheDocument();
  });

  it('blocks sign-up when the optional email is malformed', () => {
    renderPage();
    fillDetails('kamal@gmail..com');

    expect(screen.getByText('auth.reset.invalidEmail')).toBeInTheDocument();
    expect(registerUser).not.toHaveBeenCalled();
  });

  it('with an email: creates the account, sends a code and links the email', async () => {
    vi.mocked(sendRecoveryEmailCode).mockResolvedValue();
    linkRecoveryEmail.mockResolvedValue('kamal@gmail.com');
    renderPage();
    fillDetails('Kamal@Gmail.com');

    expect(await screen.findByText('auth.verifyEmail.title')).toBeInTheDocument();
    expect(registerUser).toHaveBeenCalledWith(expect.objectContaining({ mobile: '94771234567', password: 'secret123' }));
    expect(sendRecoveryEmailCode).toHaveBeenCalledWith('Kamal@Gmail.com');

    fireEvent.change(screen.getByLabelText('auth.reset.code'), { target: { value: '123 456' } });
    fireEvent.click(screen.getByText('auth.verifyEmail.verify'));

    await waitFor(() => expect(linkRecoveryEmail).toHaveBeenCalledWith('Kamal@Gmail.com', '123456', 'secret123'));
    expect(toast.success).toHaveBeenCalledWith('profile.email.saved');
    expect(await screen.findByText('Home page')).toBeInTheDocument();
  });

  it('shows the error and stays on the step when the code is wrong', async () => {
    vi.mocked(sendRecoveryEmailCode).mockResolvedValue();
    linkRecoveryEmail.mockRejectedValue(new Error('Token has expired or is invalid'));
    renderPage();
    fillDetails('kamal@gmail.com');

    await screen.findByText('auth.verifyEmail.title');
    fireEvent.change(screen.getByLabelText('auth.reset.code'), { target: { value: '000000' } });
    fireEvent.click(screen.getByText('auth.verifyEmail.verify'));

    expect(await screen.findByRole('alert')).toHaveTextContent('errors.codeInvalid');
    expect(screen.queryByText('Home page')).not.toBeInTheDocument();
  });

  it('"Skip for now" finishes sign-up without linking', async () => {
    vi.mocked(sendRecoveryEmailCode).mockResolvedValue();
    renderPage();
    fillDetails('kamal@gmail.com');

    fireEvent.click(await screen.findByText('auth.verifyEmail.skip'));

    expect(linkRecoveryEmail).not.toHaveBeenCalled();
    expect(await screen.findByText('Home page')).toBeInTheDocument();
  });

  it('never blocks sign-up if the code email cannot be sent', async () => {
    vi.mocked(sendRecoveryEmailCode).mockRejectedValue(new Error('email rate limit exceeded'));
    renderPage();
    fillDetails('kamal@gmail.com');

    expect(await screen.findByText('Home page')).toBeInTheDocument();
    expect(registerUser).toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith(expect.stringContaining('auth.verifyEmail.sendFailed'));
  });

  it('does not send a code if registration itself fails', async () => {
    registerUser.mockRejectedValue(new Error('An account with this mobile number already exists'));
    renderPage();
    fillDetails('kamal@gmail.com');

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('errors.mobileExists'));
    // ...and the message is shown under the mobile field, in the selected language
    expect(screen.getByText('errors.mobileExists')).toBeInTheDocument();
    expect(sendRecoveryEmailCode).not.toHaveBeenCalled();
    expect(screen.queryByText('auth.verifyEmail.title')).not.toBeInTheDocument();
  });
});
