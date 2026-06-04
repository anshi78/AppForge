"use client";

import React from "react";
import { useI18n } from "@/lib/i18n/i18n-provider";

const LOCALE_NAMES: Record<string, string> = {
  en: "English",
  es: "Español",
  fr: "Français",
  de: "Deutsch",
  ja: "日本語",
  pt: "Português",
  it: "Italiano",
  ko: "한국어",
  zh: "中文",
  ar: "العربية",
};

const LOCALE_FLAGS: Record<string, string> = {
  en: "🇺🇸",
  es: "🇪🇸",
  fr: "🇫🇷",
  de: "🇩🇪",
  ja: "🇯🇵",
  pt: "🇧🇷",
  it: "🇮🇹",
  ko: "🇰🇷",
  zh: "🇨🇳",
  ar: "🇸🇦",
};

export default function LocaleSwitcher() {
  const { locale, setLocale, availableLocales } = useI18n();
  const [open, setOpen] = React.useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-gray-300 
                   transition-all hover:bg-white/10 hover:border-white/20"
      >
        <span>{LOCALE_FLAGS[locale] || "🌐"}</span>
        <span>{LOCALE_NAMES[locale] || locale}</span>
        <svg className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-48 rounded-xl glass-card shadow-2xl animate-scaleIn overflow-hidden">
          {availableLocales.map((loc) => (
            <button
              key={loc}
              onClick={() => {
                setLocale(loc);
                setOpen(false);
              }}
              className={`flex w-full items-center gap-3 px-4 py-2.5 text-sm transition-colors
                ${locale === loc
                  ? "bg-indigo-500/10 text-indigo-300"
                  : "text-gray-400 hover:bg-white/5 hover:text-gray-200"
                }`}
            >
              <span>{LOCALE_FLAGS[loc] || "🌐"}</span>
              <span>{LOCALE_NAMES[loc] || loc}</span>
              {locale === loc && (
                <svg className="ml-auto h-4 w-4 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
