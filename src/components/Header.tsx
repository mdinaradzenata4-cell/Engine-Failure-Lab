import { useLang, type Lang } from '../i18n/LanguageProvider.tsx';

const LANGS: { code: Lang; label: string; nameKey: 'header.langEn' | 'header.langKa' }[] = [
  { code: 'ka', label: 'KA', nameKey: 'header.langKa' },
  { code: 'en', label: 'EN', nameKey: 'header.langEn' },
];

export function Logo() {
  return (
    <svg className="logo" viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="15" fill="currentColor" />
      <g fill="var(--accent)">
        <path d="M16 16 L16 4 A12 12 0 0 1 24 7 Z" />
        <path d="M16 16 L28 16 A12 12 0 0 1 25 24 Z" />
        <path d="M16 16 L16 28 A12 12 0 0 1 8 25 Z" />
        <path d="M16 16 L4 16 A12 12 0 0 1 7 8 Z" />
      </g>
      <circle cx="16" cy="16" r="3.5" fill="#fff" />
    </svg>
  );
}

export function Header() {
  const { lang, setLang, t } = useLang();
  return (
    <header className="site-header">
      <div className="container header-inner">
        <a className="brand" href="#top">
          <Logo />
          <span className="brand-text">
            <span className="brand-name">Engine Failure Lab</span>
            <span className="brand-tagline">{t('header.tagline')}</span>
          </span>
        </a>
        <div className="lang-toggle" role="group" aria-label={t('header.langGroup')}>
          {LANGS.map((l) => (
            <button
              key={l.code}
              type="button"
              lang={l.code}
              aria-pressed={lang === l.code}
              aria-label={t(l.nameKey)}
              onClick={() => setLang(l.code)}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}
