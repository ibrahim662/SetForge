import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';
import en from './locales/en';
import fr from './locales/fr';
import ar from './locales/ar';

const deviceLanguage = getLocales()[0]?.languageCode ?? 'en';
const supportedLangs = ['en', 'fr', 'ar'] as const;
const initialLang = supportedLangs.includes(deviceLanguage as 'en' | 'fr' | 'ar')
  ? deviceLanguage
  : 'en';

/**
 * i18n initialization promise. The root layout awaits this before rendering
 * so translations are guaranteed ready on first frame — even on slow devices.
 * `initImmediate: false` makes init synchronous in most cases, but awaiting
 * the promise is the only race-free guarantee.
 */
export const i18nReady: Promise<void> = i18n
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      fr: { translation: fr },
      ar: { translation: ar },
    },
    lng: initialLang,
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false,
    },
    compatibilityJSON: 'v4',
    initImmediate: false,
  })
  .then(() => undefined);

export default i18n;
