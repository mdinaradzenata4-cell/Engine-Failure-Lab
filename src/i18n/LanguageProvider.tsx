import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { en, type DictKey } from './en.ts';
import { ka } from './ka.ts';

export type Lang = 'en' | 'ka';
const DICTS = { en, ka };
const STORAGE_KEY = 'efl.lang';

type Vars = Record<string, string | number>;

interface LanguageContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  /** Translate a key, filling {placeholders} from vars. */
  t: (key: DictKey, vars?: Vars) => string;
  /** Format a number for the current language (fixed = always show all decimals, for axes). */
  num: (value: number, maxDecimals?: number, fixed?: boolean) => string;
  /** Format an ISO date (YYYY-MM-DD) for the current language. */
  date: (iso: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function readStoredLang(): Lang {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === 'ka' || v === 'en' ? v : 'en';
  } catch {
    return 'en'; // storage blocked (private mode etc.)
  }
}

export function LanguageProvider({ children, titleKey = 'meta.title' }: { children: ReactNode; titleKey?: DictKey }) {
  const [lang, setLangState] = useState<Lang>(readStoredLang);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* ignore: the choice just won't be remembered */
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = DICTS[lang][titleKey];
    document.querySelector('meta[name="description"]')?.setAttribute('content', DICTS[lang]['meta.description']);
  }, [lang, titleKey]);

  // Numbers and dates are formatted by hand from the dictionaries, because
  // browsers' Intl data for Georgian is not reliably available.
  const value = useMemo<LanguageContextValue>(() => {
    const dict = DICTS[lang];
    const t = (key: DictKey, vars?: Vars) => {
      const text = dict[key];
      return vars ? text.replace(/\{(\w+)\}/g, (m, name: string) => (name in vars ? String(vars[name]) : m)) : text;
    };
    return {
      lang,
      setLang,
      t,
      num: (value, maxDecimals = 0, fixed = false) => {
        const factor = 10 ** maxDecimals;
        const rounded = Math.round(Math.abs(value) * factor) / factor;
        const [int, frac] = (fixed ? rounded.toFixed(maxDecimals) : String(rounded)).split('.');
        const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, dict['number.thousandsSep']);
        return (value < 0 ? '−' : '') + grouped + (frac ? `.${frac}` : '');
      },
      date: (iso) => {
        const [year, month, day] = iso.split('-').map(Number);
        return t('date.format', { year, day, month: dict['date.months'].split('|')[month - 1] });
      },
    };
  }, [lang, setLang]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLang(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLang must be used inside LanguageProvider');
  return ctx;
}
