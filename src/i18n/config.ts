import i18n, { type BackendModule } from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import en from './locales/en.json';

// English is bundled (it is the fallback). Sinhala and Tamil are ~100 KB of
// JSON, so they are split into their own chunks and fetched only when used.
const lazyLocales: Record<string, () => Promise<{ default: Record<string, unknown> }>> = {
  si: () => import('./locales/si.json'),
  ta: () => import('./locales/ta.json'),
};

const lazyLocaleBackend: BackendModule = {
  type: 'backend',
  init() {},
  read(language, _namespace, callback) {
    const load = lazyLocales[language];
    if (!load) {
      callback(null, {}); // en is already bundled; unknown codes fall back to en
      return;
    }
    load().then(
      (mod) => callback(null, mod.default),
      (err) => callback(err, null),
    );
  },
};

/** Resolves once the detected language's translations are loaded. Render the app after this. */
export const i18nReady = i18n
  .use(lazyLocaleBackend)
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
    },
    partialBundledLanguages: true,
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false, // react already safes from xss
    },
    detection: {
      order: ['querystring', 'cookie', 'localStorage', 'navigator', 'htmlTag'],
      lookupQuerystring: 'lang',
      lookupLocalStorage: 'i18nextLng',
      caches: ['localStorage'],
    },
  });

// Keep <html lang> in step with the UI language (screen readers, browser translation, search engines).
const syncHtmlLang = (lng: string) => {
  if (typeof document !== 'undefined') document.documentElement.lang = (lng || 'en').split('-')[0];
};
syncHtmlLang(i18n.resolvedLanguage || i18n.language);
i18n.on('languageChanged', syncHtmlLang);

export default i18n;
