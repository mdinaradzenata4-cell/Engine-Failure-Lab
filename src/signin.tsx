// Entry point of /signin: Google's "Sign in with Google" button.
import { StrictMode, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { LanguageProvider, useLang } from './i18n/LanguageProvider.tsx';
import { AuthProvider, useAuth } from './auth.tsx';
import { Header } from './components/Header.tsx';
import { Footer } from './components/Footer.tsx';
import type { DictKey } from './i18n/en.ts';
import './styles.css';

// Minimal types for Google Identity Services (https://accounts.google.com/gsi/client).
interface GsiApi {
  accounts: {
    id: {
      initialize(options: { client_id: string; callback: (response: { credential: string }) => void }): void;
      renderButton(parent: HTMLElement, options: Record<string, string | number>): void;
    };
  };
}
declare global {
  interface Window {
    google?: GsiApi;
  }
}

let gsiPromise: Promise<GsiApi> | null = null;
function loadGsi(): Promise<GsiApi> {
  gsiPromise ??= new Promise<GsiApi>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () => (window.google ? resolve(window.google) : reject(new Error('no google')));
    script.onerror = () => {
      gsiPromise = null;
      reject(new Error('gsi failed'));
    };
    document.head.appendChild(script);
  });
  return gsiPromise;
}

/** Only return to pages on this site (never to another domain). */
function nextPath(): string {
  const next = new URLSearchParams(window.location.search).get('next') ?? '/';
  return next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/signin') ? next : '/';
}

type SignInError = 'invalid_token' | 'unavailable' | 'gsi' | 'network' | 'not_configured';

function SignIn() {
  const { t, lang } = useLang();
  const { state, user } = useAuth();
  const buttonRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<SignInError | null>(null);
  const [busy, setBusy] = useState(false);
  const clientId = state.status === 'ready' ? state.clientId : null;

  useEffect(() => {
    if (user) window.location.replace(nextPath());
  }, [user]);

  useEffect(() => {
    if (!clientId || user) return;
    let alive = true;
    loadGsi()
      .then((google) => {
        if (!alive || !buttonRef.current) return;
        google.accounts.id.initialize({
          client_id: clientId,
          callback: async ({ credential }) => {
            setBusy(true);
            setError(null);
            try {
              const res = await fetch('/api/auth', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ credential }),
              });
              if (res.ok) {
                window.location.replace(nextPath());
                return;
              }
              const data = (await res.json().catch(() => null)) as { error?: string } | null;
              const code = data?.error;
              setError(code === 'invalid_token' || code === 'not_configured' ? code : 'unavailable');
            } catch {
              setError('network');
            }
            setBusy(false);
          },
        });
        buttonRef.current.innerHTML = '';
        google.accounts.id.renderButton(buttonRef.current, {
          type: 'standard',
          theme: document.documentElement.getAttribute('data-theme') === 'dark' ? 'filled_black' : 'outline',
          size: 'large',
          text: 'signin_with',
          shape: 'rectangular',
          locale: lang === 'ka' ? 'ka' : 'en',
        });
      })
      .catch(() => alive && setError('gsi'));
    return () => {
      alive = false;
    };
  }, [clientId, user, lang]);

  const notConfigured = state.status === 'ready' && !clientId;

  return (
    <>
      <Header showSignIn={false} />
      <main id="main" className="container signin">
        <div className="signin-grid">
          <div className="signin-card">
            <p className="eyebrow">{t('hero.eyebrow')}</p>
            <h1>{t('signin.title')}</h1>
            <ul className="signin-points">
              <li>{t('signin.point1')}</li>
              <li>{t('signin.point2')}</li>
              <li>{t('signin.point3')}</li>
            </ul>
            {notConfigured ? (
              <p className="load-error" role="alert">
                {t('signin.notConfigured')}
              </p>
            ) : (
              <div className="signin-button" ref={buttonRef} aria-busy={busy} />
            )}
            {busy && <p className="muted" role="status">{t('signin.signingIn')}</p>}
            {error && (
              <p className="load-error" role="alert">
                {t(error === 'not_configured' ? 'signin.notConfigured' : (`signin.error.${error}` as DictKey))}
              </p>
            )}
            <p className="signin-legal">{t('signin.body')}</p>
            <p className="signin-legal">
              {t('signin.legal')} <a href="/terms">{t('footer.terms')}</a> · <a href="/privacy">{t('footer.privacy')}</a>
            </p>
          </div>
          <figure className="signin-preview">
            <img
              src={document.documentElement.getAttribute('data-theme') === 'dark' ? '/preview-dark.png' : '/preview-light.png'}
              alt={t('signin.previewAlt')}
              width={1200}
              height={760}
            />
          </figure>
        </div>
      </main>
      <Footer />
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LanguageProvider>
      <AuthProvider required={false}>
        <SignIn />
      </AuthProvider>
    </LanguageProvider>
  </StrictMode>,
);
