import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import translations, { type Lang, type Translations } from "./translations";

interface LangContextType {
  lang: Lang;
  toggleLang: () => void;
  t: <K1 extends keyof Translations>(
    section: K1,
    key: keyof Translations[K1]
  ) => string;
}

const LangContext = createContext<LangContextType>({
  lang: "vi",
  toggleLang: () => {},
  t: (section, key) => String(translations.vi[section][key as keyof typeof translations.vi[typeof section]]),
});

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => {
    try { return (localStorage.getItem("lang") as Lang) || "vi"; } catch { return "vi"; }
  });

  const toggleLang = useCallback(() => {
    setLang(prev => {
      const next: Lang = prev === "vi" ? "en" : "vi";
      try { localStorage.setItem("lang", next); } catch {}
      return next;
    });
  }, []);

  const t = useCallback(<K1 extends keyof Translations>(
    section: K1,
    key: keyof Translations[K1]
  ): string => {
    const sec = translations[lang][section] as any;
    return String(sec?.[key] ?? translations.vi[section][key as keyof typeof translations.vi[K1]] ?? key);
  }, [lang]);

  return (
    <LangContext.Provider value={{ lang, toggleLang, t }}>
      {children}
    </LangContext.Provider>
  );
}

export function useLang() {
  return useContext(LangContext);
}
