import { useEffect, useRef, useState } from 'react';
import { FaEnvelope as Envelope, FaEdit as Edit, FaCheckCircle as CheckCircle, FaEye as Eye, FaEyeSlash as EyeSlash } from 'react-icons/fa';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useUser } from '@/contexts/UserContext';
import { translateError } from '@/utils/errors';
import {
  EMAIL_RESEND_COOLDOWN,
  cleanOtpCode,
  isValidEmail,
  isValidOtpCode,
  maskEmail,
  normalizeEmail,
  sendRecoveryEmailCode,
} from '@/utils/recovery';
import SettingsCard from './SettingsCard';

type Step = 'enter' | 'code';

const primaryBtn =
  'w-full py-3 rounded-xl bg-gradient-to-r from-primary to-[hsl(173_60%_32%)] text-primary-foreground font-bold text-sm shadow-glow hover:shadow-lg hover:-translate-y-px transition-all disabled:opacity-70 disabled:cursor-not-allowed disabled:translate-y-0';

/**
 * Recovery email card on the Profile page. The email is verified with a
 * one-time code, then linked to the account so "Forgot password?" can email
 * a reset link. It is never shown publicly.
 */
export default function EmailSettings({ autoOpen = false }: { autoOpen?: boolean }) {
  const { t } = useTranslation();
  const { recoveryEmail: savedEmail, verifyCurrentPassword, linkRecoveryEmail, unlinkRecoveryEmail } = useUser();

  const cardRef = useRef<HTMLDivElement>(null);
  // Opened from the "add a recovery email" banner (/profile?addEmail=1)
  const [open, setOpen] = useState(autoOpen);
  const [step, setStep] = useState<Step>('enter');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [confirmRemove, setConfirmRemove] = useState(false);

  useEffect(() => {
    if (autoOpen) cardRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
  }, [autoOpen]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const reset = () => {
    setStep('enter');
    setEmail('');
    setPassword('');
    setShowPassword(false);
    setCode('');
    setConfirmRemove(false);
  };

  const handleSendCode = async () => {
    if (!isValidEmail(email)) { toast.error(t('profile.email.invalid')); return; }
    if (savedEmail && normalizeEmail(email) === savedEmail) { toast.info(t('profile.email.alreadySaved')); return; }
    if (!password) { toast.error(t('profile.password.required')); return; }

    setBusy(true);
    try {
      // Check the password first so a typo doesn't waste the emailed code
      if (step === 'enter' && !(await verifyCurrentPassword(password))) {
        toast.error(t('profile.email.wrongPassword'));
        return;
      }
      await sendRecoveryEmailCode(email);
      setStep('code');
      setCode('');
      setCooldown(EMAIL_RESEND_COOLDOWN);
    } catch (err) {
      toast.error(translateError(err, t, 'profile.email.sendFailed'));
    } finally {
      setBusy(false);
    }
  };

  const handleVerify = async () => {
    const cleanCode = cleanOtpCode(code);
    if (!isValidOtpCode(cleanCode)) { toast.error(t('profile.email.codeRequired')); return; }

    setBusy(true);
    try {
      await linkRecoveryEmail(email, cleanCode, password);
      toast.success(t('profile.email.saved'));
      reset();
      setOpen(false);
    } catch (err) {
      toast.error(translateError(err, t, 'profile.email.verifyFailed'));
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async () => {
    if (!confirmRemove) { setConfirmRemove(true); return; }

    setBusy(true);
    try {
      await unlinkRecoveryEmail();
      toast.success(t('profile.email.removed'));
      reset();
      setOpen(false);
    } catch (err) {
      toast.error(translateError(err, t, 'profile.email.removeFailed'));
    } finally {
      setBusy(false);
    }
  };

  const subtitle =
    savedEmail === undefined ? '…'
      : savedEmail ? (
        <span className="inline-flex items-center gap-1">
          {maskEmail(savedEmail)}
          <CheckCircle className="w-3 h-3 text-emerald-500" aria-label={t('profile.email.verified')} />
        </span>
      )
        : t('profile.email.notSet');

  return (
    <div ref={cardRef}>
    <SettingsCard
      icon={<Envelope className="w-[18px] h-[18px]" />}
      title={t('profile.email.title')}
      subtitle={subtitle}
      truncateSubtitle
      open={open}
      onToggle={() => { setOpen(!open); reset(); }}
      toggleIcon={<Edit className="w-3.5 h-3.5" />}
      delay={0.19}
    >
      <div className="p-4 flex flex-col gap-3">
        <p className="text-xs text-muted-foreground leading-relaxed">{t('profile.email.hint')}</p>

        {step === 'enter' && (
          <>
            <div className="rf-input-wrapper flex items-center">
              <input
                type="email"
                inputMode="email"
                className="rf-input w-full bg-transparent border-none focus:outline-none"
                placeholder={t('profile.email.placeholder')}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !busy) handleSendCode(); }}
                autoComplete="email"
                aria-label={t('profile.email.title')}
              />
            </div>
            <div className="rf-input-wrapper flex items-center">
              <input
                type={showPassword ? 'text' : 'password'}
                className="rf-input w-full bg-transparent border-none focus:outline-none"
                placeholder={t('profile.password.currentPlaceholder')}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !busy) handleSendCode(); }}
                autoComplete="current-password"
                aria-label={t('profile.password.current')}
              />
              <button
                type="button"
                className="p-2 text-muted-foreground"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={t('auth.togglePassword')}
              >
                {showPassword ? <EyeSlash className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <button className={primaryBtn} onClick={handleSendCode} disabled={busy}>
              {busy ? t('profile.email.sending') : t('profile.email.sendCode')}
            </button>
          </>
        )}

        {step === 'code' && (
          <>
            <p className="text-xs font-semibold">{t('profile.email.codeSent', { email: email.trim() })}</p>
            <div className="rf-input-wrapper flex items-center">
              <input
                type="text"
                inputMode="numeric"
                className="rf-input w-full bg-transparent border-none focus:outline-none tracking-[0.3em] font-bold"
                placeholder={t('profile.email.codePlaceholder')}
                value={code}
                onChange={(e) => setCode(cleanOtpCode(e.target.value))}
                onKeyDown={(e) => { if (e.key === 'Enter' && !busy) handleVerify(); }}
                autoComplete="one-time-code"
                aria-label={t('profile.email.codePlaceholder')}
                autoFocus
              />
            </div>
            <button className={primaryBtn} onClick={handleVerify} disabled={busy}>
              {busy ? t('profile.email.verifying') : t('profile.email.verify')}
            </button>
            <div className="flex justify-between text-xs">
              <button
                type="button"
                className="text-muted-foreground hover:text-primary font-semibold"
                onClick={() => { setStep('enter'); setCode(''); }}
                disabled={busy}
              >
                {t('profile.email.changeEmail')}
              </button>
              <button
                type="button"
                className="text-primary font-semibold disabled:text-muted-foreground disabled:cursor-not-allowed"
                onClick={handleSendCode}
                disabled={busy || cooldown > 0}
              >
                {cooldown > 0 ? t('profile.email.resendIn', { seconds: cooldown }) : t('profile.email.resend')}
              </button>
            </div>
          </>
        )}

        {savedEmail && step === 'enter' && (
          <button
            type="button"
            className="self-center text-xs font-semibold text-destructive hover:underline mt-1 disabled:opacity-60"
            onClick={handleRemove}
            disabled={busy}
          >
            {confirmRemove ? t('profile.email.confirmRemove') : t('profile.email.remove')}
          </button>
        )}
      </div>
    </SettingsCard>
    </div>
  );
}
