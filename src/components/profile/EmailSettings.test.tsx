import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { toast } from 'sonner';
import EmailSettings from './EmailSettings';
import * as UserContext from '@/contexts/UserContext';
import { sendRecoveryEmailCode } from '@/utils/recovery';

vi.mock('@/utils/recovery', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/utils/recovery')>()),
  sendRecoveryEmailCode: vi.fn(),
}));

vi.mock('@/utils/supabase', () => ({
  createRecoveryClient: vi.fn(),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

vi.mock('framer-motion', () => ({
  AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  motion: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    div: ({ children, initial, animate, exit, transition, ...props }: any) => <div {...props}>{children}</div>,
  },
}));

const verifyCurrentPassword = vi.fn();
const linkRecoveryEmail = vi.fn();
const unlinkRecoveryEmail = vi.fn();

function mockUser(recoveryEmail: string | null | undefined) {
  vi.spyOn(UserContext, 'useUser').mockReturnValue({
    recoveryEmail,
    verifyCurrentPassword,
    linkRecoveryEmail,
    unlinkRecoveryEmail,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } as any);
}

function openCard() {
  // The card's only button while closed is the edit toggle
  fireEvent.click(screen.getByRole('button'));
}

function fillEmailAndPassword(email: string, password: string) {
  fireEvent.change(screen.getByPlaceholderText('profile.email.placeholder'), { target: { value: email } });
  fireEvent.change(screen.getByLabelText('profile.password.current'), { target: { value: password } });
  fireEvent.click(screen.getByText('profile.email.sendCode'));
}

describe('EmailSettings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows a placeholder while the recovery email is unknown', () => {
    mockUser(undefined);
    render(<EmailSettings />);
    expect(screen.getByText('…')).toBeInTheDocument();
  });

  it('shows "not set" when no recovery email is linked', () => {
    mockUser(null);
    render(<EmailSettings />);
    expect(screen.getByText('profile.email.notSet')).toBeInTheDocument();
  });

  it('shows the linked email masked', () => {
    mockUser('kamal.perera@gmail.com');
    render(<EmailSettings />);
    expect(screen.getByText('ka***@gmail.com')).toBeInTheDocument();
  });

  it('opens straight away when asked to (banner link)', () => {
    mockUser(null);
    render(<EmailSettings autoOpen />);
    expect(screen.getByPlaceholderText('profile.email.placeholder')).toBeInTheDocument();
  });

  it('rejects an invalid email before sending anything', () => {
    mockUser(null);
    render(<EmailSettings />);
    openCard();

    fillEmailAndPassword('not-an-email', 'oldpass1');

    expect(toast.error).toHaveBeenCalledWith('profile.email.invalid');
    expect(sendRecoveryEmailCode).not.toHaveBeenCalled();
  });

  it('requires the current password before sending a code', () => {
    mockUser(null);
    render(<EmailSettings />);
    openCard();

    fillEmailAndPassword('kamal@gmail.com', '');

    expect(toast.error).toHaveBeenCalledWith('profile.password.required');
    expect(verifyCurrentPassword).not.toHaveBeenCalled();
    expect(sendRecoveryEmailCode).not.toHaveBeenCalled();
  });

  it('does not send a code when the current password is wrong', async () => {
    mockUser(null);
    verifyCurrentPassword.mockResolvedValue(false);
    render(<EmailSettings />);
    openCard();

    fillEmailAndPassword('kamal@gmail.com', 'wrongpass');

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('profile.email.wrongPassword'));
    expect(verifyCurrentPassword).toHaveBeenCalledWith('wrongpass');
    expect(sendRecoveryEmailCode).not.toHaveBeenCalled();
  });

  it('sends a code, verifies it and links the email', async () => {
    mockUser(null);
    verifyCurrentPassword.mockResolvedValue(true);
    vi.mocked(sendRecoveryEmailCode).mockResolvedValue();
    linkRecoveryEmail.mockResolvedValue('kamal@gmail.com');
    render(<EmailSettings />);
    openCard();

    fillEmailAndPassword('kamal@gmail.com', 'oldpass1');
    await waitFor(() => expect(sendRecoveryEmailCode).toHaveBeenCalledWith('kamal@gmail.com'));

    fireEvent.change(await screen.findByPlaceholderText('profile.email.codePlaceholder'), { target: { value: '12 34 56' } });
    fireEvent.click(screen.getByText('profile.email.verify'));

    await waitFor(() => expect(linkRecoveryEmail).toHaveBeenCalledWith('kamal@gmail.com', '123456', 'oldpass1'));
    expect(toast.success).toHaveBeenCalledWith('profile.email.saved');
  });

  it('shows a friendly error when the code is wrong', async () => {
    mockUser(null);
    verifyCurrentPassword.mockResolvedValue(true);
    vi.mocked(sendRecoveryEmailCode).mockResolvedValue();
    linkRecoveryEmail.mockRejectedValue(new Error('Token has expired or is invalid'));
    render(<EmailSettings />);
    openCard();

    fillEmailAndPassword('kamal@gmail.com', 'oldpass1');
    fireEvent.change(await screen.findByPlaceholderText('profile.email.codePlaceholder'), { target: { value: '000000' } });
    fireEvent.click(screen.getByText('profile.email.verify'));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('errors.codeInvalid'));
  });

  it('needs a second tap to remove the recovery email', async () => {
    mockUser('kamal@gmail.com');
    unlinkRecoveryEmail.mockResolvedValue(undefined);
    render(<EmailSettings />);
    openCard();

    fireEvent.click(screen.getByText('profile.email.remove'));
    expect(unlinkRecoveryEmail).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText('profile.email.confirmRemove'));
    await waitFor(() => expect(unlinkRecoveryEmail).toHaveBeenCalled());
    expect(toast.success).toHaveBeenCalledWith('profile.email.removed');
  });
});
