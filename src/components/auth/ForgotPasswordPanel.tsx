import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { FaEnvelope as Envelope, FaCheckCircle as CheckCircle, FaWhatsapp as Whatsapp } from 'react-icons/fa';
import { CONTACT } from '@/lib/constants';
import { translateError } from '@/utils/errors';
import { EMAIL_RESEND_COOLDOWN, isValidEmail, requestPasswordReset } from '@/utils/recovery';

interface ForgotPasswordPanelProps {
  /** Full mobile number typed on the login form (digits only), used in the WhatsApp fallback message */
  fullMobile: string;
}

/**
 * "Forgot password?" panel on the login page: emails a reset link to the
 * user's recovery email, with WhatsApp-the-admin as a fallback for accounts
 * that never added an email.
 */
export default function ForgotPasswordPanel({ fullMobile }: ForgotPasswordPanelProps) {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState('');
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleSend = async () => {
    if (!isValidEmail(email)) {
      setError(t('auth.reset.invalidEmail'));
      return;
    }
    setError('');
    setSending(true);
    try {
      await requestPasswordReset(email);
      // Always the same message: never reveal whether the email has an account
      setSentTo(email.trim());
      setCooldown(EMAIL_RESEND_COOLDOWN);
    } catch (err) {
      setError(translateError(err, t, 'auth.reset.sendFailed'));
    } finally {
      setSending(false);
    }
  };

  const whatsappText = fullMobile
    ? `Hi Admin, I forgot my password on PawConnect. Please help me reset it. My registered mobile number is: ${fullMobile}`
    : 'Hi Admin, I forgot my password on PawConnect. Please help me reset it.';

  return (
    <div
      style={{
        padding: '1rem',
        borderRadius: '0.75rem',
        backgroundColor: 'hsl(var(--muted) / 0.5)',
        border: '1px solid hsl(var(--border))',
        fontSize: '0.825rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem',
      }}
    >
      <p style={{ color: 'hsl(var(--foreground))', margin: 0, lineHeight: 1.4 }}>
        {t('auth.reset.instruction')}
      </p>

      <div className="rf-field" style={{ marginBottom: 0 }}>
        <label className="rf-label" htmlFor="forgot-email">{t('auth.reset.email')}</label>
        <div className={`rf-input-wrapper ${error ? 'error' : ''}`} style={{ display: 'flex', alignItems: 'center' }}>
          <div style={{ paddingLeft: '1rem', color: 'hsl(var(--muted-foreground))' }}>
            <Envelope className="w-4 h-4" />
          </div>
          <input
            id="forgot-email"
            type="email"
            inputMode="email"
            className="rf-input"
            placeholder={t('auth.reset.emailPlaceholder')}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !sending && cooldown === 0) handleSend();
            }}
            autoComplete="email"
            style={{ paddingLeft: '0.75rem' }}
          />
        </div>
        {error && (
          <motion.p className="rf-error" initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }}>
            {error}
          </motion.p>
        )}
      </div>

      <button
        type="button"
        onClick={handleSend}
        disabled={sending || cooldown > 0}
        className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-sm transition-all hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {sending
          ? t('auth.reset.sending')
          : cooldown > 0
            ? t('auth.reset.resendIn', { seconds: cooldown })
            : t('auth.reset.sendLink')}
      </button>

      {sentTo && (
        <motion.div
          role="status"
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            display: 'flex',
            gap: '0.5rem',
            alignItems: 'flex-start',
            padding: '0.75rem',
            borderRadius: '0.625rem',
            background: 'hsl(var(--primary) / 0.08)',
            border: '1px solid hsl(var(--primary) / 0.25)',
            color: 'hsl(var(--foreground))',
            lineHeight: 1.4,
          }}
        >
          <CheckCircle style={{ color: 'hsl(var(--primary))', flexShrink: 0, marginTop: 2 }} />
          <span>{t('auth.reset.linkSent', { email: sentTo })}</span>
        </motion.div>
      )}

      <div style={{ borderTop: '1px solid hsl(var(--border))', paddingTop: '0.75rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.625rem', textAlign: 'center' }}>
        <p style={{ color: 'hsl(var(--muted-foreground))', margin: 0, lineHeight: 1.4, fontSize: '0.78rem' }}>
          {t('auth.resetPasswordInstruction')}
        </p>
        <a
          href={`https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(whatsappText)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="whatsapp-reset-btn"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.5rem 1rem',
            backgroundColor: '#25D366',
            color: 'white',
            fontWeight: 'bold',
            fontSize: '0.78rem',
            borderRadius: '0.75rem',
            textDecoration: 'none',
            boxShadow: '0 4px 12px rgba(37, 211, 102, 0.2)',
          }}
        >
          <Whatsapp style={{ fontSize: '1rem' }} />
          <span>{t('auth.contactAdmin')}</span>
        </a>
      </div>
    </div>
  );
}
