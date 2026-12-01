// Sign-in state for every page. Pages that need sign-in (the app, the survey,
// the 404 page) send signed-out visitors to /signin; public pages (sign-in,
// Privacy Policy, Terms) only use the state to show the right header button.
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useLang } from './i18n/LanguageProvider.tsx';

export interface User {
  email: string;
  name: string;
}

type AuthState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; clientId: string | null; user: User | null };

interface AuthValue {
  state: AuthState;
  user: User | null;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

/** Send the visitor to the sign-in page and come back here afterwards. */
export function goToSignIn() {
  const next = window.location.pathname + window.location.search;
  window.location.replace(`/signin?next=${encodeURIComponent(next)}`);
}

export function AuthProvider({ children, required }: { children: ReactNode; required: boolean }) {
  const { t } = useLang();
  const [state, setState] = useState<AuthState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    fetch('/api/auth', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data: { clientId: string | null; user: User | null }) => {
        if (!alive) return;
        setState({ status: 'ready', clientId: data.clientId, user: data.user });
        if (required && !data.user) goToSignIn();
      })
      .catch(() => alive && setState({ status: 'error' }));
    return () => {
      alive = false;
    };
  }, [attempt, required]);

  const signOut = useCallback(async () => {
    await fetch('/api/auth', { method: 'DELETE' }).catch(() => undefined);
    window.location.replace('/signin');
  }, []);

  const user = state.status === 'ready' ? state.user : null;

  if (required && !user) {
    return (
      <div className="boot" role={state.status === 'error' ? 'alert' : 'status'}>
        {state.status === 'error' ? (
          <>
            <p>{t('auth.checkFailed')}</p>
            <button
              type="button"
              className="btn"
              onClick={() => {
                setState({ status: 'loading' });
                setAttempt((a) => a + 1);
              }}
            >
              {t('common.retry')}
            </button>
          </>
        ) : (
          <p>{t('auth.checking')}</p>
        )}
      </div>
    );
  }

  return <AuthContext.Provider value={{ state, user, signOut }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
