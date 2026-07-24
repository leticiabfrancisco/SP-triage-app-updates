import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import translationEN from './locales/en/concierge.json';
import translationES from './locales/es/concierge.json';
import translationDE from './locales/de/concierge.json';
import translationFR from './locales/fr/concierge.json';
import translationPT from './locales/pt/concierge.json';
import translationCN from './locales/cn/concierge.json';

import labelsEN from './locales/en/labels.json';
import labelsES from './locales/es/labels.json';
import labelsDE from './locales/de/labels.json';
import labelsFR from './locales/fr/labels.json';
import labelsPT from './locales/pt/labels.json';
import labelsCN from './locales/cn/labels.json';



export const defaultNS = 'concierge';

export const resources = {
  en: {
    concierge: translationEN,
    labels: labelsEN
  },
  es: {
    concierge: translationES,
    labels: labelsES
  },
  de: {
    concierge: translationDE,
    labels: labelsDE
  },
  fr: {
    concierge: translationFR,
    labels: labelsFR
  },
  cn: {
    concierge: translationCN,
    labels: labelsCN
  },
  pt: {
    concierge: translationPT,
    labels: labelsPT
  }
} as const;
i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: window.location.pathname.includes('/es')
      ? 'es'
      : window.location.pathname.includes('/de')
      ? 'de'
      : window.location.pathname.includes('/fr')
      ? 'fr'
      : window.location.pathname.includes('/cn')
      ? 'cn'
      : window.location.pathname.includes('/pt')
      ? 'pt'
      : 'en',
    fallbackLng: 'en',
    ns: [defaultNS],
    defaultNS,
    interpolation: {
      escapeValue: false
    }
  });

export default i18n;