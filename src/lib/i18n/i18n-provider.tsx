"use client";

import React, { createContext, useContext, useState, useCallback } from "react";
import type { I18nConfig } from "@/lib/types/config";
import { DEFAULT_TRANSLATIONS } from "./default-translations";

interface I18nContextType {
  locale: string;
  setLocale: (locale: string) => void;
  t: (key: string, fallback?: string) => string;
  availableLocales: string[];
}

const I18nContext = createContext<I18nContextType>({
  locale: "en",
  setLocale: () => {},
  t: (key) => key,
  availableLocales: ["en"],
});

export function useI18n() {
  return useContext(I18nContext);
}

interface I18nProviderProps {
  children: React.ReactNode;
  config?: I18nConfig;
}

export function I18nProvider({ children, config }: I18nProviderProps) {
  const [locale, setLocale] = useState(config?.defaultLocale || "en");

  // Merge default platform translations with app-specific translations
  const translations = {
    ...DEFAULT_TRANSLATIONS,
    ...(config?.translations || {}),
  };

  const availableLocales = config?.locales || Object.keys(DEFAULT_TRANSLATIONS);

  const t = useCallback(
    (key: string, fallback?: string): string => {
      // Try locale-specific translation
      const localeTranslations = translations[locale];
      if (localeTranslations && key in localeTranslations) {
        return localeTranslations[key];
      }

      // Try default locale
      const defaultLocale = config?.defaultLocale || "en";
      const defaultTranslations = translations[defaultLocale];
      if (defaultTranslations && key in defaultTranslations) {
        return defaultTranslations[key];
      }

      // Try English as final fallback
      const enTranslations = translations["en"];
      if (enTranslations && key in enTranslations) {
        return enTranslations[key];
      }

      // Return fallback or key itself
      return fallback || key;
    },
    [locale, translations, config?.defaultLocale]
  );

  return (
    <I18nContext.Provider value={{ locale, setLocale, t, availableLocales }}>
      {children}
    </I18nContext.Provider>
  );
}
