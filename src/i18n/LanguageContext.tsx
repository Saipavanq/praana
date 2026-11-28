import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { translations, type UiLanguage } from './translations';

interface LanguageContextValue {
  lang: UiLanguage;
  setLang: (l: UiLanguage) => void;
  autoDetect: boolean;
  setAutoDetect: (v: boolean) => void;
  t: (key: string) => string;
  detectedLang: UiLanguage | null;
  setDetectedLang: (l: UiLanguage | null) => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<UiLanguage>(() => {
    try { return (localStorage.getItem('praana_lang') as UiLanguage) || 'en'; } catch { return 'en'; }
  });
  const [autoDetect, setAutoDetectState] = useState<boolean>(() => {
    try { return localStorage.getItem('praana_autodetect') !== 'false'; } catch { return true; }
  });
  const [detectedLang, setDetectedLang] = useState<UiLanguage | null>(null);

  const setLang = (l: UiLanguage) => {
    setLangState(l);
    try { localStorage.setItem('praana_lang', l); } catch {}
  };
  const setAutoDetect = (v: boolean) => {
    setAutoDetectState(v);
    try { localStorage.setItem('praana_autodetect', String(v)); } catch {}
  };

  const t = useMemo(() => {
    const dict = translations[lang] ?? translations.en;
    return (key: string) => dict[key] ?? translations.en[key] ?? key;
  }, [lang]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo(
    () => ({ lang, setLang, autoDetect, setAutoDetect, t, detectedLang, setDetectedLang }),
    [lang, autoDetect, t, detectedLang]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
