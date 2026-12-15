import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Link } from '@/components/LocalizedLink';
import { useTranslation } from 'react-i18next';
import { FaEnvelope as Envelope, FaTimes as Close } from 'react-icons/fa';
import { useUser } from '@/contexts/UserContext';

/** After "Not now", the banner stays hidden for this long. */
export const RECOVERY_PROMPT_SNOOZE_DAYS = 14;

const dismissKey = (userId: string) => `PawConnect_recoveryPromptDismissed_${userId}`;

function isSnoozed(userId: string): boolean {
  try {
    const at = Number(localStorage.getItem(dismissKey(userId)));
    return !!at && Date.now() - at < RECOVERY_PROMPT_SNOOZE_DAYS * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

/**
 * Nudges logged-in users who have no recovery email to add one, so they can
 * reset a forgotten password themselves. Shown only when the server has
 * confirmed there is no recovery email (never while loading or on errors).
 */
export default function RecoveryEmailBanner() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { user, recoveryEmail } = useUser();
  const [dismissedFor, setDismissedFor] = useState<string | null>(null);

  if (!user || recoveryEmail !== null) return null;
  if (pathname === '/profile') return null; // the Profile page has the card itself
  if (dismissedFor === user.id || isSnoozed(user.id)) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(dismissKey(user.id), String(Date.now()));
    } catch {
      // Storage unavailable: hide for this session only
    }
    setDismissedFor(user.id);
  };

  return (
    <div className="container max-w-6xl px-4 pt-3 md:pt-0 md:-mt-4 md:mb-0">
      <div
        role="region"
        aria-label={t('recoveryPrompt.title')}
        className="flex items-center gap-3 p-3 pr-2 rounded-2xl border border-primary/20 bg-primary/5"
      >
        <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary flex-shrink-0">
          <Envelope className="w-4 h-4" />
        </div>
        <p className="flex-1 min-w-0 text-xs md:text-sm leading-snug text-foreground">
          <span className="font-bold">{t('recoveryPrompt.title')}</span>{' '}
          <span className="text-muted-foreground">{t('recoveryPrompt.text')}</span>
        </p>
        <Link
          to="/profile?addEmail=1"
          className="flex-shrink-0 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-bold no-underline hover:opacity-90 transition-opacity"
        >
          {t('recoveryPrompt.action')}
        </Link>
        <button
          type="button"
          onClick={dismiss}
          aria-label={t('recoveryPrompt.dismiss')}
          title={t('recoveryPrompt.dismiss')}
          className="flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
        >
          <Close className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}
