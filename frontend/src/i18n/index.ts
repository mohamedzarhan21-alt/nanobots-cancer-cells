import i18n from "i18next";
import { initReactI18next, useTranslation } from "react-i18next";

import type { Lang } from "../api/types";
import ar from "./ar.json";
import en from "./en.json";

const STORAGE_KEY = "nb.lang";

export function detectLanguage(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "ar" || saved === "en") return saved;
  } catch {
    /* storage can be blocked; fall through to the browser language */
  }
  return navigator.language.toLowerCase().startsWith("ar") ? "ar" : "en";
}

export function applyDocumentLanguage(lang: Lang): void {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
}

export function setLanguage(lang: Lang): void {
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    /* ignore blocked storage */
  }
  void i18n.changeLanguage(lang);
  applyDocumentLanguage(lang);
}

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, ar: { translation: ar } },
  lng: detectLanguage(),
  fallbackLng: "en",
  interpolation: { escapeValue: false },
});
applyDocumentLanguage(detectLanguage());

export interface Formatters {
  lang: Lang;
  number: (value: number, options?: Intl.NumberFormatOptions) => string;
  date: (value: string | Date) => string;
  dateTime: (value: string | Date) => string;
}

/** Locale-aware numbers and dates. Arabic uses the Egyptian locale for Arabic-Indic digits. */
export function useFormatters(): Formatters {
  const { i18n: instance } = useTranslation();
  const lang: Lang = instance.language === "ar" ? "ar" : "en";
  const locale = lang === "ar" ? "ar-EG" : "en-GB";
  return {
    lang,
    number: (value, options) => new Intl.NumberFormat(locale, options).format(value),
    date: (value) =>
      new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(value)),
    dateTime: (value) =>
      new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(
        new Date(value),
      ),
  };
}

export default i18n;
