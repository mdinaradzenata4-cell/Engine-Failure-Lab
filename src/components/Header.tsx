import { useLang, type Lang } from '../i18n/LanguageProvider.tsx';
import { useAuth } from '../auth.tsx';
import { ThemeToggle } from './ThemeToggle.tsx';

const LANGS: { code: Lang; label: string; nameKey: 'header.langEn' | 'header.langKa' }[] = [
  { code: 'ka', label: 'KA', nameKey: 'header.langKa' },
  { code: 'en', label: 'EN', nameKey: 'header.langEn' },
];

export function Logo() {
  return (
    <svg className="logo" viewBox="0 0 32 32" aria-hidden="true">
      <circle className="disc" cx="16" cy="16" r="15" />
      <g className="blade">
        <path d="M16 16 L16 4 A12 12 0 0 1 24 7 Z" />
        <path d="M16 16 L28 16 A12 12 0 0 1 25 24 Z" />
        <path d="M16 16 L16 28 A12 12 0 0 1 8 25 Z" />
        <path d="M16 16 L4 16 A12 12 0 0 1 7 8 Z" />
      </g>
      <circle className="hub" cx="16" cy="16" r="3.5" />
    </svg>
  );
}

export function Header({ showSignIn = true }: { showSignIn?: boolean }) {
  const { lang, setLang, t } = useLang();
  const { user, signOut } = useAuth();
  return (
    <header className="site-header">
      <div className="container header-inner">
        <a className="brand" href="/">
          <Logo />
          <span className="brand-text">
            <span className="brand-name">Engine Failure Lab</span>
            <span className="brand-tagline">{t('header.tagline')}</span>
          </span>
        </a>
        {showSignIn && (
          <nav className="site-nav" aria-label={t('nav.label')}>
            <a href="/#engine">{t('nav.demo')}</a>
            <a href="/#chat">{t('nav.agent')}</a>
            <a href="/#accuracy">{t('nav.accuracy')}</a>
            <a href="/survey">{t('nav.survey')}</a>
          </nav>
        )}
        <div className="header-controls">
          {user ? (
            <button
              type="button"
              className="btn header-account"
              onClick={signOut}
              title={t('auth.signedInAs', { name: user.name || user.email })}
            >
              {t('auth.signOut')}
            </button>
          ) : (
            showSignIn && (
              <a className="btn header-account" href="/signin">
                {t('auth.signIn')}
              </a>
            )
          )}
          <ThemeToggle />
          <div className="seg" role="group" aria-label={t('header.langGroup')}>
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
      </div>
    </header>
  );
}
