import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { translations, type UiLanguage } from './translations';

const SUPPORTED: UiLanguage[] = ['en', 'hi', 'ta', 'te', 'kn', 'bn', 'mr'];

function browserLanguage(): UiLanguage {
  if (typeof navigator === 'undefined') return 'en';
  const list = navigator.languages?.length ? navigator.languages : [navigator.language || 'en'];
  for (const tag of list) {
    const base = tag.toLowerCase().split('-')[0] as UiLanguage;
    if (SUPPORTED.includes(base)) return base;
  }
  return 'en';
}

interface LanguageContextValue {
  lang: UiLanguage;
  setLang: (l: UiLanguage, fromVoice?: boolean) => void;
  autoDetect: boolean;
  setAutoDetect: (v: boolean) => void;
  t: (key: string) => string;
  detectedLang: UiLanguage | null;
  setDetectedLang: (l: UiLanguage | null) => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<UiLanguage>(() => {
    try {
      const saved = localStorage.getItem('praana_lang') as UiLanguage | null;
      const wasAuto = localStorage.getItem('praana_lang_auto') === 'true';
      // A language chosen by voice auto-detection is not a durable user choice.
      // Discard it on reload and start from the device language instead.
      if (wasAuto || !saved || !SUPPORTED.includes(saved)) return browserLanguage();
      return saved;
    } catch { return 'en'; }
  });
  const [autoDetect, setAutoDetectState] = useState<boolean>(() => {
    try { return localStorage.getItem('praana_autodetect') !== 'false'; } catch { return true; }
  });
  const [detectedLang, setDetectedLang] = useState<UiLanguage | null>(null);

  const setLang = (l: UiLanguage, fromVoice = false) => {
    setLangState(l);
    try {
      localStorage.setItem('praana_lang', l);
      localStorage.setItem('praana_lang_auto', fromVoice ? 'true' : 'false');
    } catch {}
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
