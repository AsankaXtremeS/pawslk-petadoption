import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import ForgotPasswordPanel from './ForgotPasswordPanel';
import { requestPasswordReset } from '@/utils/recovery';

vi.mock('@/utils/recovery', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/utils/recovery')>()),
  requestPasswordReset: vi.fn(),
}));

vi.mock('@/utils/supabase', () => ({
  createRecoveryClient: vi.fn(),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) => (opts ? `${key} ${JSON.stringify(opts)}` : key),
  }),
}));

vi.mock('framer-motion', () => ({
  motion: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    p: ({ children, initial, animate, ...props }: any) => <p {...props}>{children}</p>,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    div: ({ children, initial, animate, ...props }: any) => <div {...props}>{children}</div>,
  },
}));

describe('ForgotPasswordPanel', () => {
  beforeEach(() => vi.clearAllMocks());

  it('validates the email before sending', () => {
    render(<ForgotPasswordPanel fullMobile="" />);
    fireEvent.change(screen.getByLabelText('auth.reset.email'), { target: { value: 'nope' } });
    fireEvent.click(screen.getByText('auth.reset.sendLink'));

    expect(screen.getByText('auth.reset.invalidEmail')).toBeInTheDocument();
    expect(requestPasswordReset).not.toHaveBeenCalled();
  });

  it('sends the link, shows a neutral message and starts a cooldown', async () => {
    vi.mocked(requestPasswordReset).mockResolvedValue();
    render(<ForgotPasswordPanel fullMobile="" />);
    fireEvent.change(screen.getByLabelText('auth.reset.email'), { target: { value: 'kamal@gmail.com' } });
    fireEvent.click(screen.getByText('auth.reset.sendLink'));

    await waitFor(() => expect(requestPasswordReset).toHaveBeenCalledWith('kamal@gmail.com'));
    expect(await screen.findByRole('status')).toHaveTextContent('auth.reset.linkSent');
    const resend = screen.getByText(/auth\.reset\.resendIn/);
    expect(resend.closest('button')).toBeDisabled();
  });

  it('shows a friendly error when sending fails', async () => {
    vi.mocked(requestPasswordReset).mockRejectedValue(new Error('email rate limit exceeded'));
    render(<ForgotPasswordPanel fullMobile="" />);
    fireEvent.change(screen.getByLabelText('auth.reset.email'), { target: { value: 'kamal@gmail.com' } });
    fireEvent.click(screen.getByText('auth.reset.sendLink'));

    expect(await screen.findByText('errors.rateLimit')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('keeps the WhatsApp fallback with the typed mobile number', () => {
    render(<ForgotPasswordPanel fullMobile="94771234567" />);
    const link = screen.getByText('auth.contactAdmin').closest('a');
    expect(link?.getAttribute('href')).toContain(encodeURIComponent('94771234567'));
  });
});
