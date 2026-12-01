import { useEffect, useState } from 'react';
import { useLang } from '../i18n/LanguageProvider.tsx';

type Theme = 'light' | 'dark';
const STORAGE_KEY = 'efl.theme';

const readTheme = (): Theme => (document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

function savedTheme(): Theme | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === 'light' || v === 'dark' ? v : null;
  } catch {
    return null;
  }
}

/** Light/dark switch. The first paint uses the inline script in index.html. */
export function ThemeToggle() {
  const { t } = useLang();
  const [theme, setTheme] = useState<Theme>(readTheme);

  // Until the visitor picks a theme, follow the device setting when it changes.
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const onChange = () => {
      if (savedTheme()) return;
      const next: Theme = mq.matches ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', next);
      setTheme(next);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  function toggle() {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* storage blocked: the choice lasts until the page is closed */
    }
    setTheme(next);
  }

  const toLight = theme === 'dark';
  return (
    <button
      type="button"
      className="btn theme-toggle"
      onClick={toggle}
      aria-label={t(toLight ? 'theme.switchToLight' : 'theme.switchToDark')}
      title={t(toLight ? 'theme.switchToLight' : 'theme.switchToDark')}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {toLight ? (
          <path
            fill="currentColor"
            d="M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM11 1h2v3h-2zm0 19h2v3h-2zM3.5 4.9l1.4-1.4 2.1 2.1-1.4 1.4zm13.5 13.5 1.4-1.4 2.1 2.1-1.4 1.4zM1 11h3v2H1zm19 0h3v2h-3zM3.5 19.1l2.1-2.1 1.4 1.4-2.1 2.1zM17 5.6l2.1-2.1 1.4 1.4-2.1 2.1z"
          />
        ) : (
          <path fill="currentColor" d="M20.7 14.6A8.6 8.6 0 0 1 9.4 3.3a9 9 0 1 0 11.3 11.3z" />
        )}
      </svg>
      <span className="theme-label">{t(toLight ? 'theme.light' : 'theme.dark')}</span>
    </button>
  );
}
