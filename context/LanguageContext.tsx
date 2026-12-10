import React, { createContext, useContext, useState, useEffect } from 'react';
import { translations, Language } from '../locales/translations';

type Vars = Record<string, string | number>;

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  /** Translate a dotted key; `{name}` placeholders are filled from vars. */
  t: (key: string, vars?: Vars) => string;
  /** BCP-47 locale for dates (ru-RU / kk-KZ / en-US). */
  locale: string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const isLang = (v: unknown): v is Language => v === 'ru' || v === 'kz' || v === 'en';

// Some browsers ship without Kazakh date data and print "M12 13"; fall back to Russian dates there.
const kkDates = (() => {
  try { return /желтоқсан/i.test(new Date(2026, 11, 1).toLocaleDateString('kk-KZ', { month: 'long' })); } catch { return false; }
})();

export const localeOf = (lang: Language) => (lang === 'en' ? 'en-US' : lang === 'kz' ? (kkDates ? 'kk-KZ' : 'ru-RU') : 'ru-RU');

const lookup = (lang: Language, path: string): unknown => {
  let current: any = translations[lang];
  for (const key of path.split('.')) {
    if (current == null || current[key] === undefined) return undefined;
    current = current[key];
  }
  return current;
};

/** Translate outside React (toasts, helpers). Falls back to Russian, then to the key. */
export const translate = (lang: Language, path: string, vars?: Vars): string => {
  let value = lookup(lang, path);
  if (value === undefined) {
    if (import.meta.env?.DEV) console.warn(`Missing translation for key: ${path} in language: ${lang}`);
    value = lookup('ru', path);
  }
  if (typeof value !== 'string') return value === undefined ? path : (value as any);
  return vars ? value.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : m)) : value;
};

const readSaved = (): Language => {
  try {
    const saved = localStorage.getItem('fd_language');
    return isLang(saved) ? saved : 'ru';
  } catch {
    return 'ru';
  }
};

let activeLanguage: Language = readSaved();
/** Current UI language for non-React modules. */
export const getLanguage = () => activeLanguage;

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Read synchronously so the first paint is already in the saved language.
  const [language, setLanguage] = useState<Language>(activeLanguage);

  useEffect(() => {
    activeLanguage = language;
    document.documentElement.lang = language === 'kz' ? 'kk' : language;
  }, [language]);

  const handleSetLanguage = (lang: Language) => {
    activeLanguage = lang;
    setLanguage(lang);
    localStorage.setItem('fd_language', lang);
  };

  const t = (path: string, vars?: Vars) => translate(language, path, vars);

  return (
    <LanguageContext.Provider value={{ language, setLanguage: handleSetLanguage, t, locale: localeOf(language) }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
