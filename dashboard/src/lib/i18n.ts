import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

import en from "../locales/en";
import tr from "../locales/tr";
import de from "../locales/de";
import es from "../locales/es";
import zh from "../locales/zh";
import ru from "../locales/ru";
import ar from "../locales/ar";

export const SUPPORTED_LANGUAGES = [
  { code: "en", label: "English",  flag: "🇬🇧", dir: "ltr" },
  { code: "tr", label: "Türkçe",   flag: "🇹🇷", dir: "ltr" },
  { code: "de", label: "Deutsch",  flag: "🇩🇪", dir: "ltr" },
  { code: "es", label: "Español",  flag: "🇪🇸", dir: "ltr" },
  { code: "zh", label: "中文",     flag: "🇨🇳", dir: "ltr" },
  { code: "ru", label: "Русский",  flag: "🇷🇺", dir: "ltr" },
  { code: "ar", label: "العربية", flag: "🇸🇦", dir: "rtl" },
] as const;

export type LangCode = typeof SUPPORTED_LANGUAGES[number]["code"];

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: { en: { translation: en }, tr: { translation: tr }, de: { translation: de },
                 es: { translation: es }, zh: { translation: zh }, ru: { translation: ru },
                 ar: { translation: ar } },
    fallbackLng: "en",
    supportedLngs: ["en", "tr", "de", "es", "zh", "ru", "ar"],
    interpolation: { escapeValue: false },
    detection: {
      order: ["localStorage", "navigator", "htmlTag"],
      caches: ["localStorage"],
    },
  });

i18n.on("languageChanged", (lang) => {
  const found = SUPPORTED_LANGUAGES.find(l => l.code === lang);
  document.documentElement.lang = lang;
  document.documentElement.dir  = found?.dir ?? "ltr";
});

export default i18n;
