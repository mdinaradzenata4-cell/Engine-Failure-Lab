import { useEffect, useId, useState, type FormEvent } from 'react';
import { useLang } from '../i18n/LanguageProvider.tsx';

type ErrorCode = 'not_configured' | 'unavailable' | 'invalid_request' | 'unauthenticated' | 'network';

/** "Was this result useful?" for the selected engine. Saved without name or email. */
export function Feedback({ engineId }: { engineId: number }) {
  const { t } = useLang();
  const [useful, setUseful] = useState<'yes' | 'no' | null>(null);
  const [comment, setComment] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'done'>('idle');
  const [error, setError] = useState<ErrorCode | 'choose' | null>(null);
  const commentId = useId();

  // A new engine is a new result: start over.
  useEffect(() => {
    setUseful(null);
    setComment('');
    setStatus('idle');
    setError(null);
  }, [engineId]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!useful) {
      setError('choose');
      return;
    }
    setStatus('sending');
    setError(null);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ engineId, useful, comment }),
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

  if (status === 'done') {
    return (
      <div className="feedback" role="status">
        <p className="feedback-done">{t('feedback.thanks', { id: engineId })}</p>
      </div>
    );
  }

  return (
    <form className="feedback" onSubmit={submit} aria-labelledby={`${commentId}-title`}>
      <div className="feedback-row">
        <h3 id={`${commentId}-title`}>{t('feedback.title')}</h3>
        <div className="seg" role="group" aria-labelledby={`${commentId}-title`}>
          <button type="button" aria-pressed={useful === 'yes'} onClick={() => setUseful('yes')}>
            {t('feedback.yes')}
          </button>
          <button type="button" aria-pressed={useful === 'no'} onClick={() => setUseful('no')}>
            {t('feedback.no')}
          </button>
        </div>
      </div>
      <label htmlFor={commentId} className="question-label">
        {t('feedback.commentLabel')}
      </label>
      <textarea id={commentId} rows={2} maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)} />
      {error && (
        <p className="load-error" role="alert">
          {error === 'choose' ? t('feedback.chooseFirst') : t(`store.error.${error}`)}
        </p>
      )}
      <div className="feedback-actions">
        <button type="submit" className="btn" disabled={status === 'sending'}>
          {status === 'sending' ? t('feedback.sending') : t('feedback.send')}
        </button>
        <span className="field-hint">{t('feedback.note')}</span>
      </div>
    </form>
  );
}
