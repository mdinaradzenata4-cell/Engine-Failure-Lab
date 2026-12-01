// Entry point of /survey (sign-in required): the course-guide survey.
import { StrictMode, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { LanguageProvider, useLang } from './i18n/LanguageProvider.tsx';
import { AuthProvider, useAuth } from './auth.tsx';
import { Header } from './components/Header.tsx';
import { Footer } from './components/Footer.tsx';
import type { DictKey } from './i18n/en.ts';
import { CHOICES, TEXTS, type ChoiceQuestion, type TextQuestion } from '../shared/survey.ts';
import './styles.css';

type Status = 'idle' | 'sending' | 'done';
type ErrorCode = 'required' | 'not_configured' | 'unavailable' | 'invalid_request' | 'unauthenticated' | 'network';

function Choice({ q, value, onChange }: { q: ChoiceQuestion; value: string; onChange: (v: string) => void }) {
  const { t } = useLang();
  return (
    <fieldset className="question">
      <legend>
        {t(`survey.q.${q}` as DictKey)} <span aria-hidden="true">*</span>
      </legend>
      {CHOICES[q].map((c) => (
        <label key={c} className="option">
          <input type="radio" name={q} value={c} checked={value === c} onChange={() => onChange(c)} required />
          <span>{t(`survey.${q}.${c}` as DictKey)}</span>
        </label>
      ))}
    </fieldset>
  );
}

function Text({ q, value, onChange }: { q: TextQuestion; value: string; onChange: (v: string) => void }) {
  const { t } = useLang();
  return (
    <div className="question">
      <label htmlFor={`q-${q}`} className="question-label">
        {t(`survey.q.${q}` as DictKey)}
      </label>
      <textarea id={`q-${q}`} rows={3} maxLength={TEXTS[q]} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function Survey() {
  const { t } = useLang();
  const { user } = useAuth();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [consent, setConsent] = useState(false);
  const [includeEmail, setIncludeEmail] = useState(false);
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState<ErrorCode | null>(null);
  const set = (k: string) => (v: string) => setAnswers((a) => ({ ...a, [k]: v }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    const complete = (Object.keys(CHOICES) as ChoiceQuestion[]).every((q) => answers[q]);
    if (!complete || !consent) {
      setError('required');
      return;
    }
    setStatus('sending');
    setError(null);
    try {
      const res = await fetch('/api/survey', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...answers, consent: true, includeEmail }),
      });
      if (res.ok) {
        setStatus('done');
        return;
      }
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      const code = data?.error;
      setError(code === 'not_configured' || code === 'invalid_request' || code === 'unauthenticated' ? code : 'unavailable');
    } catch {
      setError('network');
    }
    setStatus('idle');
  }

  return (
    <>
      <Header />
      <main id="main" className="container survey">
        <h1>{t('survey.title')}</h1>
        <p className="lead">{t('survey.intro')}</p>
        {status === 'done' ? (
          <div className="notice" role="status">
            <div>
              <strong>{t('survey.success')}</strong>
              <p>
                <a href="/">{t('survey.back')}</a>
              </p>
            </div>
          </div>
        ) : (
          <form className="survey-form" onSubmit={submit} noValidate>
            <Choice q="role" value={answers.role ?? ''} onChange={set('role')} />
            <Choice q="last_time" value={answers.last_time ?? ''} onChange={set('last_time')} />
            <Text q="how_now" value={answers.how_now ?? ''} onChange={set('how_now')} />
            <Choice q="frequency" value={answers.frequency ?? ''} onChange={set('frequency')} />
            <Text q="tried" value={answers.tried ?? ''} onChange={set('tried')} />
            <Choice q="most_helpful" value={answers.most_helpful ?? ''} onChange={set('most_helpful')} />
            {answers.most_helpful === 'other' && (
              <Text q="most_helpful_other" value={answers.most_helpful_other ?? ''} onChange={set('most_helpful_other')} />
            )}
            <label className="option consent">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required />
              <span>
                {t('survey.consent')} <span aria-hidden="true">*</span> <a href="/privacy">{t('footer.privacy')}</a>
              </span>
            </label>
            <label className="option">
              <input type="checkbox" checked={includeEmail} onChange={(e) => setIncludeEmail(e.target.checked)} />
              <span>{t('survey.includeEmail', { email: user?.email ?? '' })}</span>
            </label>
            {error && (
              <p className="load-error" role="alert">
                {error === 'required' ? t('survey.required') : t(`store.error.${error}`)}
              </p>
            )}
            <div>
              <button type="submit" className="btn btn-primary" disabled={status === 'sending'}>
                {status === 'sending' ? t('survey.sending') : t('survey.submit')}
              </button>
            </div>
          </form>
        )}
      </main>
      <Footer />
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LanguageProvider titleKey="survey.title">
      <AuthProvider required>
        <Survey />
      </AuthProvider>
    </LanguageProvider>
  </StrictMode>,
);
