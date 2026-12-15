import { useEffect, useRef, useState } from 'react';
import '../welcome.css';
import { useNavigate, Link } from '@/components/LocalizedLink';
import { motion } from 'framer-motion';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  FaPaw as PawPrint,
  FaArrowLeft as ArrowLeft,
  FaArrowRight as ArrowRight,
  FaKey as Key,
  FaLock as Lock,
  FaEye as Eye,
  FaEyeSlash as EyeSlash,
  FaEnvelope as Envelope,
  FaExclamationTriangle as Warning,
} from 'react-icons/fa';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { useUser } from '@/contexts/UserContext';
import { usePageMeta } from '@/hooks/usePageMeta';
import { NOINDEX_META } from '@/lib/seo';
import { createRecoveryClient } from '@/utils/supabase';
import { translateError } from '@/utils/errors';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import {
  cleanOtpCode,
  isValidEmail,
  isValidOtpCode,
  normalizeEmail,
  parseRecoveryHash,
} from '@/utils/recovery';

type Stage = 'checking' | 'form' | 'code' | 'invalid';

const MIN_PASSWORD_LENGTH = 6;

interface PasswordInputProps {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  onEnter: () => void;
  autoFocus?: boolean;
}

function PasswordInput({ id, label, placeholder, value, onChange, onEnter, autoFocus }: PasswordInputProps) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  return (
    <div className="rf-field">
      <label className="rf-label" htmlFor={id}>{label}</label>
      <div className="rf-input-wrapper" style={{ display: 'flex', alignItems: 'center' }}>
        <div style={{ paddingLeft: '1rem', color: 'hsl(var(--muted-foreground))' }}>
          <Lock className="w-4 h-4" />
        </div>
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          className="rf-input"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') onEnter(); }}
          autoComplete="new-password"
          autoFocus={autoFocus}
          style={{ paddingLeft: '0.75rem' }}
        />
        <button
          type="button"
          onClick={() => setVisible(!visible)}
          aria-label={t('auth.togglePassword')}
          style={{ padding: '0 1rem', color: 'hsl(var(--muted-foreground))', display: 'flex', alignItems: 'center', background: 'none', border: 'none', cursor: 'pointer' }}
        >
          {visible ? <EyeSlash className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}

/**
 * Landing page of the password reset email.
 * - Link flow: the URL fragment carries a short-lived recovery session.
 * - Code flow (fallback): the user types their email + the code from the email.
 * Either way, the new password is saved by complete_password_reset.
 */
export default function ResetPassword() {
  usePageMeta(NOINDEX_META['/reset-password']);
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { completePasswordReset } = useUser();

  const clientRef = useRef<SupabaseClient | null>(null);
  const [stage, setStage] = useState<Stage>('checking');

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const { hasSession, error: linkError } = parseRecoveryHash(window.location.hash);

    if (linkError) {
      // Expired / already used link: drop the error fragment from the URL
      window.history.replaceState(window.history.state, '', window.location.pathname);
      setStage('invalid');
      return;
    }

    if (!hasSession) {
      // Opened directly (or the link was consumed by a mail scanner): use the code
      clientRef.current = createRecoveryClient();
      setStage('code');
      return;
    }

    // The client reads the session from the URL fragment and then clears it
    const client = createRecoveryClient({ detectSessionInUrl: true });
    clientRef.current = client;
    let cancelled = false;
    client.auth.getSession().then(({ data }) => {
      if (!cancelled) setStage(data.session ? 'form' : 'invalid');
    }).catch(() => {
      if (!cancelled) setStage('invalid');
    });
    return () => { cancelled = true; };
  }, []);

  const handleVerifyCode = async () => {
    const cleanCode = cleanOtpCode(code);
    if (!isValidEmail(email)) { setError(t('auth.reset.invalidEmail')); return; }
    if (!isValidOtpCode(cleanCode)) { setError(t('auth.reset.invalidCode')); return; }

    const client = clientRef.current ?? createRecoveryClient();
    clientRef.current = client;
    setBusy(true);
    setError('');
    try {
      const { error: verifyError } = await client.auth.verifyOtp({
        email: normalizeEmail(email),
        token: cleanCode,
        type: 'recovery',
      });
      if (verifyError) throw new Error(verifyError.message);
      setStage('form');
    } catch (err) {
      setError(translateError(err, t, 'auth.reset.codeFailed'));
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async () => {
    if (newPassword.length < MIN_PASSWORD_LENGTH) { setError(t('auth.errors.passwordLength')); return; }
    if (newPassword !== confirmPassword) { setError(t('auth.reset.mismatch')); return; }
    if (!clientRef.current) { setStage('invalid'); return; }

    setBusy(true);
    setError('');
    try {
      await completePasswordReset(newPassword, clientRef.current);
      toast.success(t('auth.reset.success'));
      navigate('/', { replace: true });
    } catch (err) {
      const msg = (err as Error).message || '';
      if (/invalid or has expired/i.test(msg)) {
        setStage('invalid');
      } else {
        setError(translateError(err, t, 'auth.reset.saveFailed'));
      }
    } finally {
      setBusy(false);
    }
  };

  const headerIcon = stage === 'invalid' ? <Warning /> : stage === 'code' ? <Envelope /> : <Key />;
  const title =
    stage === 'invalid' ? t('auth.reset.invalidTitle')
      : stage === 'code' ? t('auth.reset.codeTitle')
        : t('auth.reset.title');
  const subtitle =
    stage === 'invalid' ? t('auth.reset.invalidDesc')
      : stage === 'code' ? t('auth.reset.codeDesc')
        : stage === 'checking' ? t('auth.reset.checking')
          : t('auth.reset.subtitle');

  return (
    <div className="register-flow-page">
      <div className="rf-bg-pattern" />

      <div className="rf-topbar">
        <motion.button
          className="rf-back-btn"
          onClick={() => navigate('/login')}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          aria-label={t('auth.reset.backToLogin')}
        >
          <ArrowLeft />
        </motion.button>
        <div className="rf-logo">
          <PawPrint />
          <span>PawConnect</span>
        </div>
        <LanguageSwitcher />
      </div>

      <div className="rf-content rf-scrollable">
        <motion.div
          key={stage}
          className="rf-step-content"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <div className="rf-step-header">
            <div className="rf-step-icon">{headerIcon}</div>
            <h2 className="rf-step-title">{title}</h2>
            <p style={{ color: 'hsl(var(--muted-foreground))', fontSize: '0.85rem', marginTop: '-0.25rem', lineHeight: 1.45 }}>
              {subtitle}
            </p>
          </div>

          {stage === 'checking' && (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '1.5rem 0' }}>
              <div className="rf-spinner" style={{ borderColor: 'hsl(var(--primary) / 0.25)', borderTopColor: 'hsl(var(--primary))' }} />
            </div>
          )}

          {stage === 'form' && (
            <div className="rf-form">
              <PasswordInput
                id="reset-new-password"
                label={t('auth.reset.newPassword')}
                placeholder={t('profile.password.newPlaceholder')}
                value={newPassword}
                onChange={(v) => { setNewPassword(v); if (error) setError(''); }}
                onEnter={handleSave}
                autoFocus
              />
              <PasswordInput
                id="reset-confirm-password"
                label={t('auth.reset.confirmPassword')}
                placeholder={t('auth.reset.confirmPlaceholder')}
                value={confirmPassword}
                onChange={(v) => { setConfirmPassword(v); if (error) setError(''); }}
                onEnter={handleSave}
              />
              {error && (
                <motion.p className="rf-error" role="alert" initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }}>
                  {error}
                </motion.p>
              )}
              <motion.button
                className="rf-submit-btn"
                onClick={handleSave}
                disabled={busy}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
              >
                {busy ? <div className="rf-spinner" /> : (<><span>{t('auth.reset.save')}</span><ArrowRight /></>)}
              </motion.button>
            </div>
          )}

          {stage === 'code' && (
            <div className="rf-form">
              <div className="rf-field">
                <label className="rf-label" htmlFor="reset-email">{t('auth.reset.email')}</label>
                <div className="rf-input-wrapper" style={{ display: 'flex', alignItems: 'center' }}>
                  <div style={{ paddingLeft: '1rem', color: 'hsl(var(--muted-foreground))' }}>
                    <Envelope className="w-4 h-4" />
                  </div>
                  <input
                    id="reset-email"
                    type="email"
                    inputMode="email"
                    className="rf-input"
                    placeholder={t('auth.reset.emailPlaceholder')}
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); if (error) setError(''); }}
                    autoComplete="email"
                    style={{ paddingLeft: '0.75rem' }}
                  />
                </div>
              </div>
              <div className="rf-field">
                <label className="rf-label" htmlFor="reset-code">{t('auth.reset.code')}</label>
                <div className="rf-input-wrapper">
                  <input
                    id="reset-code"
                    type="text"
                    inputMode="numeric"
                    className="rf-input"
                    placeholder={t('auth.reset.codePlaceholder')}
                    value={code}
                    onChange={(e) => { setCode(cleanOtpCode(e.target.value)); if (error) setError(''); }}
                    onKeyDown={(e) => { if (e.key === 'Enter') handleVerifyCode(); }}
                    autoComplete="one-time-code"
                    style={{ letterSpacing: '0.3em', fontWeight: 700 }}
                  />
                </div>
              </div>
              {error && (
                <motion.p className="rf-error" role="alert" initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }}>
                  {error}
                </motion.p>
              )}
              <motion.button
                className="rf-submit-btn"
                onClick={handleVerifyCode}
                disabled={busy}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
              >
                {busy ? <div className="rf-spinner" /> : (<><span>{t('auth.reset.verify')}</span><ArrowRight /></>)}
              </motion.button>
              <p className="gs-login-link" style={{ textAlign: 'center', marginTop: '0.5rem' }}>
                <Link to="/login?forgot=1" className="gs-login-btn">{t('auth.reset.requestNew')}</Link>
              </p>
            </div>
          )}

          {stage === 'invalid' && (
            <div className="rf-form">
              <motion.button
                className="rf-submit-btn"
                onClick={() => navigate('/login?forgot=1')}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
              >
                <span>{t('auth.reset.requestNew')}</span>
                <ArrowRight />
              </motion.button>
              <p className="gs-login-link" style={{ textAlign: 'center', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  className="gs-login-btn"
                  style={{ background: 'none', border: 'none', cursor: 'pointer' }}
                  onClick={() => {
                    clientRef.current = createRecoveryClient();
                    setError('');
                    setStage('code');
                  }}
                >
                  {t('auth.reset.haveCode')}
                </button>
              </p>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
