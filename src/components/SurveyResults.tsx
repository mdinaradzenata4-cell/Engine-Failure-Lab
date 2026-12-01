import { useEffect, useState } from 'react';
import { useLang } from '../i18n/LanguageProvider.tsx';
import type { DictKey } from '../i18n/en.ts';
import { CHOICES, CHOICE_QUESTIONS } from '../../shared/survey.ts';

type Counts = Record<string, Record<string, number>>;
type State =
  | { status: 'loading' }
  | { status: 'error'; code: 'not_configured' | 'unavailable' }
  | { status: 'ready'; n: number; counts: Counts };

/** Live counts of the multiple-choice survey answers (no names, emails or written answers). */
export function SurveyResults() {
  const { t, num } = useLang();
  const [state, setState] = useState<State>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    fetch('/api/survey', { cache: 'no-store' })
      .then(async (res) => {
        const data = (await res.json().catch(() => null)) as { n?: number; counts?: Counts; error?: string } | null;
        if (!alive) return;
        if (res.ok && data && typeof data.n === 'number' && data.counts) setState({ status: 'ready', n: data.n, counts: data.counts });
        else setState({ status: 'error', code: data?.error === 'not_configured' ? 'not_configured' : 'unavailable' });
      })
      .catch(() => alive && setState({ status: 'error', code: 'unavailable' }));
    return () => {
      alive = false;
    };
  }, [attempt]);

  return (
    <section className="section" id="insights" aria-labelledby="insights-title">
      <div className="container">
        <div className="section-head">
          <h2 id="insights-title">{t('insights.title')}</h2>
          <p className="section-lead">{t('insights.lead')}</p>
        </div>

        {state.status === 'loading' && <p className="muted" role="status">{t('insights.loading')}</p>}
        {state.status === 'error' && (
          <div className="load-error" role="alert">
            <span>{t(`insights.error.${state.code}`)}</span>
            {state.code === 'unavailable' && (
              <button type="button" className="btn" onClick={() => setAttempt((a) => a + 1)}>
                {t('common.retry')}
              </button>
            )}
          </div>
        )}
        {state.status === 'ready' && (
          <>
            <p className="insights-n">{t('insights.n', { n: num(state.n) })}</p>
            {state.n === 0 ? (
              <p className="muted">{t('insights.empty')}</p>
            ) : (
              <div className="insights-grid">
                {CHOICE_QUESTIONS.map((q) => {
                  const counts = state.counts[q] ?? {};
                  return (
                    <div key={q} className="insight">
                      <h3>{t(`survey.q.${q}` as DictKey)}</h3>
                      <ul className="bars">
                        {CHOICES[q].map((c) => {
                          const v = counts[c] ?? 0;
                          return (
                            <li key={c}>
                              <span className="bar-label">{t(`survey.${q}.${c}` as DictKey)}</span>
                              <span className="bar-track" aria-hidden="true">
                                <span className="bar-fill" style={{ width: `${(v / state.n) * 100}%` }} />
                              </span>
                              <span className="bar-value">{num(v)}</span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                })}
              </div>
            )}
            <p className="muted">{t('insights.updated')}</p>
          </>
        )}
        <p>
          <a className="btn btn-primary" href="/survey">
            {t('insights.take')}
          </a>
        </p>
      </div>
    </section>
  );
}
