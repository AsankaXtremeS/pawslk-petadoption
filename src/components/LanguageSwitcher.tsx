import { useTranslation } from 'react-i18next';
import { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FaCaretDown as CaretDown } from 'react-icons/fa';
import { useUser } from '@/contexts/UserContext';
import { LANGUAGES } from '@/lib/constants';
import { localizePath, pageLangFromUrl, splitLangPath } from '@/lib/langPath';

export default function LanguageSwitcher({ mini = false }: { mini?: boolean }) {
  const { t, i18n } = useTranslation();
  const { user, updateUser } = useUser();
  const [isOpen, setIsOpen] = useState(false);
  const { pathname, search, hash } = useLocation();
  const navigate = useNavigate();
  const dropdownRef = useRef<HTMLDivElement>(null);

  const currentLanguage = LANGUAGES.find(l => l.code === i18n.language) || LANGUAGES[0];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLanguageChange = async (code: string) => {
    setIsOpen(false);
    // Pages with a URL per language list them as hreflang alternates (usePageMeta):
    // go to this page's URL in `code` (App's LanguageSync then switches the language).
    const alternate = document.head.querySelector<HTMLLinkElement>(`link[rel="alternate"][hreflang="${code}"]`);
    const target = alternate ? new URL(alternate.href).pathname : undefined;
    if (target && target !== pathname) {
      navigate(target + search + hash);
    } else if (pageLangFromUrl(pathname) && splitLangPath(pathname).lang !== undefined && !alternate) {
      // A prefixed page without that language (e.g. an article not translated into it): English version
      navigate(localizePath(splitLangPath(pathname).path, code) + search + hash);
      i18n.changeLanguage(code);
    } else {
      i18n.changeLanguage(code);
    }
    
    // If user is logged in, sync with database
    if (user && user.language !== code) {
      try {
        await updateUser({ language: code as 'en' | 'si' | 'ta' });
      } catch (err) {
        console.error('Failed to update language preference:', err);
      }
    }
  };

  if (mini) {
    return (
      <div className="relative" ref={dropdownRef}>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="w-10 h-10 rounded-xl flex items-center justify-center bg-muted/60 text-muted-foreground transition-all hover:bg-primary/10 hover:text-primary"
        >
          <span className="text-lg">{currentLanguage.flag}</span>
        </button>

        {isOpen && (
            <div
              className="absolute bottom-full right-0 mb-3 bg-background border rounded-2xl shadow-xl overflow-hidden min-w-[140px] z-50 p-1.5 animate-in fade-in-0 zoom-in-95 slide-in-from-bottom-2 duration-150"
            >
              <div className="text-[10px] font-bold text-muted-foreground px-3 py-1 uppercase tracking-wider">{t('auth.language')}</div>
              {LANGUAGES.map(lang => (
                <button
                  key={lang.code}
                  onClick={() => handleLanguageChange(lang.code)}
                  className={`
                    w-full flex items-center gap-3 px-3 py-2 rounded-xl transition-all
                    ${i18n.language === lang.code ? 'bg-primary/10 text-primary' : 'hover:bg-muted font-medium text-foreground'}
                  `}
                >
                  <span className="text-base">{lang.flag}</span>
                  <span className="text-xs">{lang.nativeLabel}</span>
                </button>
              ))}
            </div>
          )}
      </div>
    );
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-label={`${currentLanguage.nativeLabel} (${t('auth.language')})`}
        aria-haspopup="true"
        aria-expanded={isOpen}
        className="flex items-center gap-1.5 h-9 px-3 lg:px-4 rounded-full bg-white border border-border hover:bg-muted/40 transition-colors text-[13px] font-semibold text-foreground"
      >
        <span>{currentLanguage.nativeLabel}</span>
        <CaretDown className={`h-2.5 w-2.5 text-foreground/70 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
          <div
            className="absolute top-full right-0 mt-2 bg-background border rounded-2xl shadow-xl overflow-hidden min-w-[160px] z-50 p-1.5 animate-in fade-in-0 zoom-in-95 slide-in-from-top-2 duration-150"
          >
            {LANGUAGES.map(lang => (
              <button
                key={lang.code}
                onClick={() => handleLanguageChange(lang.code)}
                className={`
                  w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-all
                  ${i18n.language === lang.code ? 'bg-primary text-primary-foreground shadow-sm' : 'hover:bg-muted text-muted-foreground font-medium'}
                `}
              >
                <div className="flex items-center gap-3">
                  <span className="text-lg leading-none">{lang.flag}</span>
                  <div className="flex flex-col items-start leading-none">
                    <span className="text-[11px] font-bold">{lang.nativeLabel}</span>
                    <span className="text-[9px] opacity-70">{lang.label}</span>
                  </div>
                </div>
                {i18n.language === lang.code && <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />}
              </button>
            ))}
          </div>
        )}
    </div>
  );
}
