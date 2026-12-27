import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from '../locales/en.json';
import fil from '../locales/fil.json';

// To add a language: create locales/xx.json, import it, and add it to this list.
export const languages = { en: { label: 'English', strings: en }, fil: { label: 'Filipino', strings: fil } };

let saved = 'en';
try { saved = localStorage.getItem('everwish-lang') || (navigator.language.startsWith('fil') || navigator.language.startsWith('tl') ? 'fil' : 'en'); } catch { /* ignore */ }
i18n.use(initReactI18next).init({
  resources: Object.fromEntries(Object.entries(languages).map(([k, v]) => [k, { translation: v.strings }])),
  lng: languages[saved] ? saved : 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});
document.documentElement.lang = i18n.language;
i18n.on('languageChanged', (lng) => {
  document.documentElement.lang = lng;
  try { localStorage.setItem('everwish-lang', lng); } catch { /* ignore */ }
});
export default i18n;
