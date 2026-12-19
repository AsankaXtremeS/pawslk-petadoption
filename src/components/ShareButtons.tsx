import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FaCheck as Check, FaFacebookF as Facebook, FaLink as LinkIcon, FaShareAlt as ShareIcon, FaWhatsapp as WhatsApp } from 'react-icons/fa';
import { FaXTwitter as XTwitter } from 'react-icons/fa6';
import { absoluteUrl } from '@/lib/seo';

/** Share links for an article (plain URLs, so they work before the JS loads). */
function shareLinks(url: string, title: string) {
  const u = encodeURIComponent(url);
  const text = encodeURIComponent(title);
  return [
    { network: 'WhatsApp', href: `https://wa.me/?text=${text}%20${u}`, Icon: WhatsApp },
    { network: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${u}`, Icon: Facebook },
    { network: 'X', href: `https://twitter.com/intent/tweet?url=${u}&text=${text}`, Icon: XTwitter },
  ];
}

const ROUND =
  'inline-flex items-center justify-center h-10 w-10 rounded-full border border-border bg-white dark:bg-card text-slate-700 dark:text-foreground hover:border-primary/40 hover:text-teal-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

/**
 * Share row for an article page: the phone's share sheet where there is one,
 * then WhatsApp, Facebook, X and "copy link". `path` is the article's URL path.
 * Renders the same markup on the server and the first client render (the share
 * sheet button appears after mount), so it is safe in prerendered pages.
 */
export default function ShareButtons({ path, title, label, className = '' }: { path: string; title: string; label?: string; className?: string }) {
  const { t } = useTranslation();
  const url = absoluteUrl(path);
  const [canNativeShare, setCanNativeShare] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCanNativeShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function');
  }, []);

  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(id);
  }, [copied]);

  const nativeShare = async () => {
    try {
      await navigator.share({ title, url });
    } catch {
      // Cancelled by the user, or not allowed: nothing to do
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      window.prompt(t('articles.copyLink'), url);
    }
  };

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {label && <span className="mr-1 text-sm font-semibold text-foreground">{label}</span>}
      {canNativeShare && (
        <button
          type="button"
          onClick={nativeShare}
          className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-primary text-primary-foreground text-sm font-bold shadow-sm hover:bg-primary/90 transition-colors"
        >
          <ShareIcon className="h-3.5 w-3.5" aria-hidden="true" />
          {t('articles.share')}
        </button>
      )}
      {shareLinks(url, title).map(({ network, href, Icon }) => (
        <a
          key={network}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={ROUND}
          aria-label={t('articles.shareOn', { network })}
          title={t('articles.shareOn', { network })}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </a>
      ))}
      <button
        type="button"
        onClick={copyLink}
        className={`${ROUND} ${copied ? 'border-teal-600 text-teal-700' : ''}`}
        aria-label={copied ? t('articles.copied') : t('articles.copyLink')}
        title={copied ? t('articles.copied') : t('articles.copyLink')}
      >
        {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <LinkIcon className="h-4 w-4" aria-hidden="true" />}
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {copied ? t('articles.copied') : ''}
      </span>
    </div>
  );
}
