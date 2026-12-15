// Drop-in replacements for react-router's Link and useNavigate that keep the
// visitor's language in the URL: <Link to="/animals"> becomes /si/animals for a
// Sinhala visitor (see src/lib/langPath.ts). Untranslated pages are unchanged.
import { forwardRef, useCallback } from 'react';
import { Link as RouterLink, useNavigate as useRouterNavigate, type LinkProps, type NavigateOptions, type To } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { localizePath } from '@/lib/langPath';

function useLang() {
  const { i18n } = useTranslation();
  return i18n?.resolvedLanguage || i18n?.language;
}

export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link({ to, ...props }, ref) {
  const lang = useLang();
  return <RouterLink ref={ref} to={typeof to === 'string' ? localizePath(to, lang) : to} {...props} />;
});

export function useNavigate() {
  const navigate = useRouterNavigate();
  const lang = useLang();
  return useCallback(
    (to: To | number, options?: NavigateOptions) => {
      if (typeof to === 'number') return navigate(to);
      return navigate(typeof to === 'string' ? localizePath(to, lang) : to, options);
    },
    [navigate, lang],
  );
}
