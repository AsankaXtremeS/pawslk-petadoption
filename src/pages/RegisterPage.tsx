import { useState, useEffect } from 'react';
import '../welcome.css';
import { useSearchParams } from 'react-router-dom';
import { useNavigate, Link } from '@/components/LocalizedLink';
import { motion, AnimatePresence } from 'framer-motion';
import { FaPaw as PawPrint, FaArrowLeft as ArrowLeft, FaArrowRight as ArrowRight, FaGlobeAsia as Globe, FaLock as Lock, FaEye as Eye, FaEyeSlash as EyeSlash, FaShieldAlt as Shield, FaEnvelope as Envelope } from 'react-icons/fa';
import { useUser } from '@/contexts/UserContext';
import { toast } from 'sonner';
import { useTranslation, Trans } from 'react-i18next';
import { safeRedirect } from '@/lib/utils';
import { COUNTRY_CODES, LANGUAGES, type Language } from '@/lib/constants';
import { errorKey, translateError } from '@/utils/errors';
import {
  EMAIL_RESEND_COOLDOWN,
  cleanOtpCode,
  isValidEmail,
  isValidOtpCode,
  sendRecoveryEmailCode,
} from '@/utils/recovery';

const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 300 : -300,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -300 : 300,
    opacity: 0,
  }),
};
import { usePageMeta } from '@/hooks/usePageMeta';
import { NOINDEX_META } from '@/lib/seo';

export default function RegisterPage() {
  usePageMeta(NOINDEX_META['/register']);
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = safeRedirect(searchParams.get('redirect'));
  const { registerUser, linkRecoveryEmail, isRegistered } = useUser();

  // 1 = language, 2 = details, 3 = verify the optional recovery email
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [direction, setDirection] = useState(1);
  const [name, setName] = useState('');
  const [countryCode, setCountryCode] = useState('+94');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  // Keeps the user on this page after the account is created, for the email step
  const [holdRedirect, setHoldRedirect] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; mobile?: string; password?: string; email?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showTerms, setShowTerms] = useState(false);

  // Auto-select language if passed in query params
  useEffect(() => {
    const lang = searchParams.get('lang') as Language;
    if (lang && ['en', 'si', 'ta'].includes(lang)) {
      i18n.changeLanguage(lang);
      setStep(2);
    }
  }, [searchParams, i18n]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  // If already logged in, redirect immediately (except during the email step)
  if (isRegistered && !holdRedirect) {
    navigate(redirectTo, { replace: true });
    return null;
  }

  const handleLanguageSelect = (lang: Language) => {
    i18n.changeLanguage(lang);
    setDirection(1);
    setStep(2);
  };

  /** Leave the sign-up flow (the account already exists at this point) */
  const finish = () => {
    setPassword('');
    setHoldRedirect(false);
    navigate(redirectTo, { replace: true });
  };

  const handleBack = () => {
    if (step === 3) {
      finish();
    } else if (step === 2) {
      setDirection(-1);
      setStep(1);
    } else {
      navigate(-1);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: { name?: string; mobile?: string; password?: string; email?: string } = {};

    if (!name.trim()) {
      newErrors.name = t('auth.errors.nameRequired');
    }

    let cleanMobile = mobile.replace(/[^0-9]/g, '');
    if (cleanMobile.startsWith('0')) {
      cleanMobile = cleanMobile.substring(1);
    }

    if (!cleanMobile) {
      newErrors.mobile = t('auth.errors.mobileRequired');
    } else if (!/^[0-9]{9}$/.test(cleanMobile)) {
      newErrors.mobile = t('auth.errors.mobileInvalid');
    }

    if (!password) {
      newErrors.password = t('auth.errors.passwordRequired');
    } else if (password.length < 6) {
      newErrors.password = t('auth.errors.passwordLength');
    }

    if (email.trim() && !isValidEmail(email)) {
      newErrors.email = t('auth.reset.invalidEmail');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    performRegistration();
  };

  const handleAgree = async () => {
    setShowTerms(false);
    performRegistration();
  };

  const performRegistration = async () => {
    setIsSubmitting(true);

    let cleanMobile = mobile.replace(/[^0-9]/g, '');
    if (cleanMobile.startsWith('0')) cleanMobile = cleanMobile.substring(1);
    
    const fullMobile = countryCode.replace('+', '') + cleanMobile;
    const wantsEmail = !!email.trim();
    if (wantsEmail) setHoldRedirect(true);

    try {
      await registerUser({
        name: name.trim(),
        mobile: fullMobile,
        password,
        countryCode,
        language: i18n.language as Language,
      });
    } catch (err) {
      setHoldRedirect(false);
      // Server messages are English; show them in the selected language
      const key = errorKey(err);
      const msg = t(key ?? 'errors.registerFailed');
      if (key === 'errors.mobileExists' || key === 'errors.mobileTooLong') setErrors(prev => ({ ...prev, mobile: msg }));
      if (key === 'errors.nameTooLong') setErrors(prev => ({ ...prev, name: msg }));
      if (key === 'auth.errors.passwordLength') setErrors(prev => ({ ...prev, password: msg }));
      toast.error(msg);
      setIsSubmitting(false);
      return;
    }

    toast.success(t('auth.registerWelcomeToast'));

    if (!wantsEmail) {
      setIsSubmitting(false);
      navigate(redirectTo, { replace: true });
      return;
    }

    // The account exists now. The email is optional, so a problem here never blocks sign-up.
    try {
      await sendRecoveryEmailCode(email);
      setCooldown(EMAIL_RESEND_COOLDOWN);
      setDirection(1);
      setStep(3);
    } catch (err) {
      const reason = errorKey(err);
      toast.error(reason ? `${t('auth.verifyEmail.sendFailed')} ${t(reason)}` : t('auth.verifyEmail.sendFailed'));
      finish();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyEmail = async () => {
    const cleanCode = cleanOtpCode(code);
    if (!isValidOtpCode(cleanCode)) { setCodeError(t('profile.email.codeRequired')); return; }

    setIsVerifying(true);
    setCodeError('');
    try {
      await linkRecoveryEmail(email, cleanCode, password);
      toast.success(t('profile.email.saved'));
      finish();
    } catch (err) {
      setCodeError(translateError(err, t, 'profile.email.verifyFailed'));
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResendCode = async () => {
    try {
      await sendRecoveryEmailCode(email);
      setCooldown(EMAIL_RESEND_COOLDOWN);
      setCodeError('');
    } catch (err) {
      setCodeError(translateError(err, t, 'profile.email.sendFailed'));
    }
  };

  const handleSkipEmail = () => {
    toast(t('auth.verifyEmail.skipped'));
    finish();
  };

  return (
    <div className="register-flow-page">
      <div className="rf-bg-pattern" />

      {/* Terms & Conditions Modal */}
      <AnimatePresence>
        {showTerms && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center px-4 bg-background/80 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-card border shadow-2xl rounded-3xl max-w-lg w-full overflow-hidden"
            >
              <div className="p-6 md:p-8 space-y-6">
                <div className="flex items-center gap-4 text-primary">
                  <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
                    <Shield className="text-2xl" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold font-heading">{t('auth.termsTitle')}</h3>
                    <p className="text-sm text-muted-foreground">{t('auth.termsAndPrivacy')}</p>
                  </div>
                </div>

                <div className="bg-muted/30 p-5 rounded-2xl border border-dashed text-sm leading-relaxed text-muted-foreground">
                  <p className="font-medium text-foreground mb-2">{t('auth.termsHeading')}</p>
                  {t('auth.termsWarning')}
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    onClick={() => setShowTerms(false)}
                    className="flex-1 py-3 px-6 rounded-xl border font-medium hover:bg-muted transition-colors"
                  >
                    {t('common.cancel')}
                  </button>
                  <button
                    onClick={handleAgree}
                    className="flex-[2] py-3 px-6 rounded-xl bg-primary text-primary-foreground font-bold hover:opacity-90 transition-opacity shadow-lg shadow-primary/20"
                  >
                    {t('auth.iAgree')}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Top bar */}
      <div className="rf-topbar">
        <motion.button
          className="rf-back-btn"
          onClick={handleBack}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <ArrowLeft />
          <span>{step === 2 ? t('common.back') : ''}</span>
        </motion.button>

        <div className="rf-logo">
          <PawPrint />
          <span>PawConnect</span>
        </div>

        {/* Step indicator */}
        <div className="rf-steps">
          <div className={`rf-step-dot ${step >= 1 ? 'active' : ''}`} />
          <div className="rf-step-line" />
          <div className={`rf-step-dot ${step >= 2 ? 'active' : ''}`} />
        </div>
      </div>

      {/* Content area */}
      <div className="rf-content rf-scrollable">
        <AnimatePresence mode="wait" custom={direction}>
          {step === 1 && (
            <motion.div
              key="step-1"
              className="rf-step-content"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.3, ease: 'easeInOut' }}
            >
              <div className="rf-step-header">
                <div className="rf-step-icon">
                  <Globe />
                </div>
                <h2 className="rf-step-title">{t('auth.chooseLanguage')}</h2>
              </div>

              <div className="rf-lang-grid">
                {LANGUAGES.map((lang) => (
                  <motion.button
                    key={lang.code}
                    className={`rf-lang-card ${i18n.language === lang.code ? 'selected' : ''}`}
                    onClick={() => handleLanguageSelect(lang.code)}
                    whileHover={{ scale: 1.03, y: -2 }}
                    whileTap={{ scale: 0.97 }}
                  >
                    <span className="rf-lang-flag">{lang.flag}</span>
                    <span className="rf-lang-native">{lang.nativeLabel}</span>
                    <span className="rf-lang-label">{lang.label}</span>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step-2"
              className="rf-step-content"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.3, ease: 'easeInOut' }}
            >
              <div className="rf-step-header">
                <div className="rf-step-icon">
                  <PawPrint />
                </div>
                <h2 className="rf-step-title">{t('auth.yourDetails')}</h2>
                <p className="rf-step-subtitle" style={{ color: 'hsl(var(--muted-foreground))', fontSize: '0.85rem', marginTop: '-0.25rem' }}>
                  {t('auth.alreadyHaveAccount')}{' '}
                  <Link 
                    to={`/login?lang=${i18n.language}${redirectTo !== '/' ? `&redirect=${encodeURIComponent(redirectTo)}` : ''}`}
                    className="text-primary hover:underline font-medium"
                  >
                    {t('common.login')}
                  </Link>
                </p>
              </div>

              <div className="rf-form">
                {/* Name Input */}
                <div className="rf-field">
                  <label className="rf-label" htmlFor="register-name">{t('auth.name')}</label>
                  <div className={`rf-input-wrapper ${errors.name ? 'error' : ''}`}>
                    <input
                      id="register-name"
                      type="text"
                      className="rf-input"
                      placeholder={t('auth.namePlaceholder')}
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name) setErrors(prev => ({ ...prev, name: undefined }));
                      }}
                      autoComplete="name"
                    />
                  </div>
                  {errors.name && (
                    <motion.p
                      className="rf-error"
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      {errors.name}
                    </motion.p>
                  )}
                </div>

                {/* Mobile Input */}
                <div className="rf-field">
                  <label className="rf-label" htmlFor="register-mobile">{t('auth.mobile')}</label>
                  <div className={`rf-input-wrapper rf-mobile-input ${errors.mobile ? 'error' : ''}`}>
                    <select
                      className="rf-country-code"
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                      aria-label={t('auth.countryCode')}
                    >
                      {COUNTRY_CODES.map(cc => (
                        <option key={cc.code} value={cc.code}>
                          {cc.flag} {cc.code}
                        </option>
                      ))}
                    </select>
                    <div className="rf-input-divider" />
                    <input
                      id="register-mobile"
                      type="tel"
                      className="rf-input"
                      placeholder={t('auth.mobilePlaceholder')}
                      value={mobile}
                      onChange={(e) => {
                        const val = e.target.value.replace(/[^0-9\s]/g, '');
                        setMobile(val);
                        if (errors.mobile) setErrors(prev => ({ ...prev, mobile: undefined }));
                      }}
                      autoComplete="tel"
                    />
                  </div>
                  {errors.mobile && (
                    <motion.p
                      className="rf-error"
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      {errors.mobile}
                    </motion.p>
                  )}
                </div>

                {/* Password Input */}
                <div className="rf-field">
                  <label className="rf-label" htmlFor="register-password">{t('auth.password')}</label>
                  <div className={`rf-input-wrapper ${errors.password ? 'error' : ''}`} style={{ display: 'flex', alignItems: 'center' }}>
                    <div style={{ paddingLeft: '1rem', color: 'hsl(var(--muted-foreground))' }}>
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      id="register-password"
                      type={showPassword ? "text" : "password"}
                      className="rf-input"
                      placeholder={t('auth.createPasswordPlaceholder')}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (errors.password) setErrors(prev => ({ ...prev, password: undefined }));
                      }}
                      autoComplete="new-password"
                      style={{ paddingLeft: '0.75rem' }}
                    />
                    <button
                      type="button"
                      className="rf-toggle-password"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={t('auth.togglePassword')}
                      style={{ padding: '0 1rem', color: 'hsl(var(--muted-foreground))', display: 'flex', alignItems: 'center', background: 'none', border: 'none', cursor: 'pointer' }}
                    >
                      {showPassword ? <EyeSlash className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {errors.password && (
                    <motion.p
                      className="rf-error"
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      {errors.password}
                    </motion.p>
                  )}
                </div>

                {/* Optional recovery email */}
                <div className="rf-field">
                  <label className="rf-label" htmlFor="register-email">{t('auth.emailOptional')}</label>
                  <div className={`rf-input-wrapper ${errors.email ? 'error' : ''}`} style={{ display: 'flex', alignItems: 'center' }}>
                    <div style={{ paddingLeft: '1rem', color: 'hsl(var(--muted-foreground))' }}>
                      <Envelope className="w-4 h-4" />
                    </div>
                    <input
                      id="register-email"
                      type="email"
                      inputMode="email"
                      className="rf-input"
                      placeholder={t('auth.reset.emailPlaceholder')}
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (errors.email) setErrors(prev => ({ ...prev, email: undefined }));
                      }}
                      autoComplete="email"
                      style={{ paddingLeft: '0.75rem' }}
                    />
                  </div>
                  {errors.email ? (
                    <motion.p
                      className="rf-error"
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      {errors.email}
                    </motion.p>
                  ) : (
                    <p style={{ color: 'hsl(var(--muted-foreground))', fontSize: '0.75rem', paddingLeft: '0.25rem', lineHeight: 1.4 }}>
                      {t('auth.emailHint')}
                    </p>
                  )}
                </div>

                {/* Submit Button */}
                <motion.button
                  className="rf-submit-btn"
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                >
                  {isSubmitting ? (
                    <div className="rf-spinner" />
                  ) : (
                    <>
                      <span>{t('auth.createAccount')}</span>
                      <ArrowRight />
                    </>
                  )}
                </motion.button>

                {/* Terms Disclaimer */}
                <p className="text-[11px] text-center text-muted-foreground mt-4 leading-relaxed">
                  <Trans 
                    i18nKey="auth.agreeDisclaimer"
                    components={[
                      <button 
                        key="terms"
                        type="button"
                        onClick={() => setShowTerms(true)}
                        className="text-primary hover:underline font-medium"
                      />,
                      <button 
                        key="privacy"
                        type="button"
                        onClick={() => navigate('/privacy')}
                        className="text-primary hover:underline font-medium"
                      />
                    ]}
                  />
                </p>


              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step-3"
              className="rf-step-content"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.3, ease: 'easeInOut' }}
            >
              <div className="rf-step-header">
                <div className="rf-step-icon">
                  <Envelope />
                </div>
                <h2 className="rf-step-title">{t('auth.verifyEmail.title')}</h2>
                <p style={{ color: 'hsl(var(--muted-foreground))', fontSize: '0.85rem', marginTop: '-0.25rem', lineHeight: 1.45 }}>
                  {t('auth.verifyEmail.subtitle', { email: email.trim() })}
                </p>
              </div>

              <div className="rf-form">
                <div className="rf-field">
                  <label className="rf-label" htmlFor="register-email-code">{t('auth.reset.code')}</label>
                  <div className={`rf-input-wrapper ${codeError ? 'error' : ''}`}>
                    <input
                      id="register-email-code"
                      type="text"
                      inputMode="numeric"
                      className="rf-input"
                      placeholder={t('auth.reset.codePlaceholder')}
                      value={code}
                      onChange={(e) => { setCode(cleanOtpCode(e.target.value)); if (codeError) setCodeError(''); }}
                      onKeyDown={(e) => { if (e.key === 'Enter' && !isVerifying) handleVerifyEmail(); }}
                      autoComplete="one-time-code"
                      autoFocus
                      style={{ letterSpacing: '0.3em', fontWeight: 700 }}
                    />
                  </div>
                  {codeError && (
                    <motion.p className="rf-error" role="alert" initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }}>
                      {codeError}
                    </motion.p>
                  )}
                </div>

                <motion.button
                  className="rf-submit-btn"
                  onClick={handleVerifyEmail}
                  disabled={isVerifying}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                >
                  {isVerifying ? <div className="rf-spinner" /> : (<><span>{t('auth.verifyEmail.verify')}</span><ArrowRight /></>)}
                </motion.button>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
                  <button
                    type="button"
                    className="gs-login-btn"
                    onClick={handleResendCode}
                    disabled={cooldown > 0 || isVerifying}
                    style={{ opacity: cooldown > 0 ? 0.6 : 1, cursor: cooldown > 0 ? 'not-allowed' : 'pointer' }}
                  >
                    {cooldown > 0 ? t('profile.email.resendIn', { seconds: cooldown }) : t('profile.email.resend')}
                  </button>
                  <button
                    type="button"
                    className="gs-login-btn"
                    onClick={handleSkipEmail}
                    disabled={isVerifying}
                    style={{ color: 'hsl(var(--muted-foreground))' }}
                  >
                    {t('auth.verifyEmail.skip')}
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
