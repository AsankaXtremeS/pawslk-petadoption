import { useState } from 'react';
import '../welcome.css';
import { useSearchParams } from 'react-router-dom';
import { useNavigate, Link } from '@/components/LocalizedLink';
import { motion, AnimatePresence } from 'framer-motion';
import { FaPaw as PawPrint, FaArrowLeft as ArrowLeft, FaArrowRight as ArrowRight, FaPhone as Phone, FaLock as Lock, FaEye as Eye, FaEyeSlash as EyeSlash } from 'react-icons/fa';
import { useUser } from '@/contexts/UserContext';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { safeRedirect } from '@/lib/utils';
import { COUNTRY_CODES } from '@/lib/constants';
import { usePageMeta } from '@/hooks/usePageMeta';
import { NOINDEX_META } from '@/lib/seo';
import ForgotPasswordPanel from '@/components/auth/ForgotPasswordPanel';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { errorKey } from '@/utils/errors';

export default function LoginPage() {
  usePageMeta(NOINDEX_META['/login']);
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = safeRedirect(searchParams.get('redirect'));
  
  const { loginByMobile, isRegistered } = useUser();

  const [countryCode, setCountryCode] = useState('+94');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  // /login?forgot=1 (e.g. from an expired reset link) opens the reset panel directly
  const [showForgotInfo, setShowForgotInfo] = useState(searchParams.get('forgot') === '1');
  // Translation key of the current error (translated at render, so it follows language changes)
  const [error, setError] = useState('');
  // Which input the error belongs to (red border + message placement)
  const [errorField, setErrorField] = useState<'mobile' | 'password' | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const showError = (message: string, field: 'mobile' | 'password' | null) => {
    setError(message);
    setErrorField(field);
  };
  const clearError = () => {
    if (error) setError('');
    if (errorField) setErrorField(null);
  };

  // If already logged in, redirect immediately
  if (isRegistered) {
    navigate(redirectTo, { replace: true });
    return null;
  }

  const handleSubmit = async () => {
    let clean = mobile.replace(/[^0-9]/g, '');
    
    // Automatically strip leading zero if present (e.g. 076... -> 76...)
    if (clean.startsWith('0')) {
      clean = clean.substring(1);
    }
    
    if (!clean) {
      showError('auth.errors.mobileRequired', 'mobile');
      return;
    }
    if (!/^[0-9]{9}$/.test(clean)) {
      showError('auth.errors.mobileInvalid', 'mobile');
      return;
    }
    if (!password) {
      showError('auth.errors.passwordRequired', 'password');
      return;
    }

    setIsSubmitting(true);
    showError('', null);

    const fullMobile = countryCode.replace('+', '') + clean;
    try {
      await loginByMobile(fullMobile, password);
      toast.success(t('auth.welcomeToast'));
      navigate(redirectTo, { replace: true });
    } catch (err) {
      // Server messages are English; show them in the selected language
      const key = errorKey(err) ?? 'auth.errors.loginFailed';
      showError(key, key === 'errors.invalidPassword' ? 'password' : key === 'errors.noAccount' ? 'mobile' : null);
      toast.error(t(key));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="register-flow-page">
      <div className="rf-bg-pattern" />

      {/* Top bar */}
      <div className="rf-topbar">
        <motion.button
          className="rf-back-btn"
          onClick={() => navigate(-1)}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <ArrowLeft />
        </motion.button>

        <div className="rf-logo">
          <PawPrint />
          <span>PawConnect</span>
        </div>

        <LanguageSwitcher />
      </div>

      {/* Content */}
      <div className="rf-content rf-scrollable">
        <motion.div
          className="rf-step-content"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <div className="rf-step-header">
            <div className="rf-step-icon">
              <Phone />
            </div>
            <h2 className="rf-step-title">{t('auth.welcomeBack')}</h2>
            <p style={{ color: 'hsl(var(--muted-foreground))', fontSize: '0.85rem', marginTop: '-0.25rem' }}>
              {t('auth.loginSubtitle')}
            </p>
          </div>

          <div className="rf-form">
            {/* Mobile Input */}
            <div className="rf-field">
              <label className="rf-label" htmlFor="login-mobile">{t('auth.mobile')}</label>
              <div className={`rf-input-wrapper rf-mobile-input ${errorField === 'mobile' ? 'error' : ''}`}>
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
                  id="login-mobile"
                  type="tel"
                  className="rf-input"
                  placeholder="7X XXX XXXX"
                  value={mobile}
                  onChange={(e) => {
                    const val = e.target.value.replace(/[^0-9\s]/g, '');
                    setMobile(val);
                    clearError();
                  }}
                  autoComplete="tel"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSubmit();
                  }}
                />
              </div>
              {error && errorField !== 'password' && (
                <motion.p
                  className="rf-error"
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  {t(error)}
                </motion.p>
              )}
            </div>

            {/* Password Input */}
            <div className="rf-field">
              <label className="rf-label" htmlFor="login-password">{t('auth.password')}</label>
              <div className={`rf-input-wrapper ${errorField === 'password' ? 'error' : ''}`} style={{ display: 'flex', alignItems: 'center' }}>
                <div style={{ paddingLeft: '1rem', color: 'hsl(var(--muted-foreground))' }}>
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  className="rf-input"
                  placeholder={t('auth.passwordPlaceholder')}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    clearError();
                  }}
                  autoComplete="current-password"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSubmit();
                  }}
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
              {error && errorField === 'password' && (
                <motion.p
                  className="rf-error"
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  {t(error)}
                </motion.p>
              )}
            </div>

            {/* Forgot Password Link & Section */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '-0.5rem', marginBottom: '0.75rem' }}>
              <button
                type="button"
                onClick={() => setShowForgotInfo(!showForgotInfo)}
                className="hover:underline transition-all text-xs font-semibold"
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'hsl(var(--primary))',
                  cursor: 'pointer',
                  padding: '4px 0'
                }}
              >
                {t('auth.forgotPassword')}
              </button>
            </div>

            <AnimatePresence>
              {showForgotInfo && (
                <motion.div
                  initial={{ opacity: 0, height: 0, marginTop: 0 }}
                  animate={{ opacity: 1, height: 'auto', marginTop: 8, marginBottom: 16 }}
                  exit={{ opacity: 0, height: 0, marginTop: 0, marginBottom: 0 }}
                  transition={{ duration: 0.2 }}
                  style={{ overflow: 'hidden' }}
                >
                  <ForgotPasswordPanel
                    fullMobile={mobile.replace(/[^0-9]/g, '') ? `${countryCode.replace('+', '')}${mobile.replace(/[^0-9]/g, '')}` : ''}
                  />
                </motion.div>
              )}
            </AnimatePresence>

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
                  <span>{t('common.login')}</span>
                  <ArrowRight />
                </>
              )}
            </motion.button>

            {/* Register link */}
            <p className="gs-login-link" style={{ textAlign: 'center', marginTop: '0.5rem' }}>
              {t('auth.noAccount')}{' '}
              <Link
                to={`/register?lang=${i18n.language}${redirectTo !== '/' ? `&redirect=${encodeURIComponent(redirectTo)}` : ''}`}
                className="gs-login-btn"
              >
                {t('common.signup')}
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
