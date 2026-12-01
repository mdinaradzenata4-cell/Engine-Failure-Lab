import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useLang } from '../i18n/LanguageProvider.tsx';
import type { DictKey } from '../i18n/en.ts';
import { goToSignIn } from '../auth.tsx';

interface Message {
  role: 'user' | 'assistant';
  text: string;
  tools?: string[];
}

const ERROR_CODES = ['rate_limit', 'unavailable', 'missing_key', 'auth', 'config', 'no_answer', 'invalid_request', 'network', 'unauthenticated'] as const;
type ErrorCode = (typeof ERROR_CODES)[number];
const SUGGESTIONS: DictKey[] = ['chat.suggest.1', 'chat.suggest.2', 'chat.suggest.3', 'chat.suggest.4'];
const MAX_HISTORY = 12; // must match the server's limit
const MAX_CHARS = 1000;

async function askAgent(engineId: number, lang: string, messages: Message[]): Promise<{ reply: string; toolsUsed: string[] }> {
  let history = messages.slice(-MAX_HISTORY).map(({ role, text }) => ({ role, text }));
  while (history.length && history[0].role === 'assistant') history = history.slice(1);
  let res: Response;
  try {
    res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ engineId, lang, messages: history }),
      signal: AbortSignal.timeout(90_000),
    });
  } catch {
    throw 'network' satisfies ErrorCode;
  }
  const data = (await res.json().catch(() => null)) as { reply?: string; toolsUsed?: string[]; error?: string } | null;
  if (res.ok && data?.reply) return { reply: data.reply, toolsUsed: data.toolsUsed ?? [] };
  const code = data?.error;
  if (code && (ERROR_CODES as readonly string[]).includes(code)) throw code as ErrorCode;
  throw (res.status === 429 ? 'rate_limit' : 'unavailable') satisfies ErrorCode;
}

export function Chat({ engineId }: { engineId: number }) {
  const { t, lang } = useLang();
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ErrorCode | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const inputId = useId();
  const hintId = useId();

  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, pending, error]);

  async function run(history: Message[]) {
    setPending(true);
    setError(null);
    try {
      const { reply, toolsUsed } = await askAgent(engineId, lang, history);
      setMessages([...history, { role: 'assistant', text: reply, tools: toolsUsed }]);
    } catch (code) {
      setError(code as ErrorCode);
    } finally {
      setPending(false);
    }
  }

  function send(text: string) {
    const q = text.trim().slice(0, MAX_CHARS);
    if (!q || pending) return;
    const history = [...messages, { role: 'user' as const, text: q }];
    setMessages(history);
    setDraft('');
    void run(history);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    send(draft);
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send(draft);
    }
  }

  const toolNames = (tools: string[]) => tools.map((name) => (TOOL_LABELS[name] ? t(TOOL_LABELS[name]) : name)).join(', ');

  return (
    <section className="section" id="chat" aria-labelledby="chat-title">
      <div className="container">
        <div className="section-head">
          <h2 id="chat-title">{t('chat.title')}</h2>
          <p className="section-lead">{t('chat.lead')}</p>
        </div>
        <div className="panel chat">
          <div className="panel-bar">
            <span>{t('chat.context', { id: engineId })}</span>
            {messages.length > 0 && (
              <button
                type="button"
                className="link-btn"
                onClick={() => {
                  setMessages([]);
                  setError(null);
                }}
                disabled={pending}
              >
                {t('chat.clear')}
              </button>
            )}
          </div>

          <div className="chat-log" ref={logRef} role="log" aria-live="polite" aria-busy={pending}>
            {messages.length === 0 && !pending && <p className="chat-empty">{t('chat.empty')}</p>}
            {messages.map((m, i) => (
              <div key={i} className={`msg msg-${m.role}`}>
                <span className="msg-who">{m.role === 'user' ? t('chat.you') : t('chat.agent')}</span>
                <div className="msg-text">{m.text}</div>
                {m.tools && m.tools.length > 0 && (
                  <div className="msg-tools">{t('chat.toolsUsed', { tools: toolNames(m.tools) })}</div>
                )}
              </div>
            ))}
            {pending && (
              <div className="msg msg-assistant msg-pending" role="status">
                <span className="spinner" aria-hidden="true" /> {t('chat.thinking')}
              </div>
            )}
            {error && (
              <div className="chat-error" role="alert">
                <span>{t(`chat.error.${error}`)}</span>
                {error === 'unauthenticated' ? (
                  <button type="button" className="btn" onClick={goToSignIn}>
                    {t('auth.signIn')}
                  </button>
                ) : (
                  error !== 'missing_key' &&
                  error !== 'auth' && (
                    <button type="button" className="btn" onClick={() => run(messages)} disabled={pending}>
                      {t('chat.retry')}
                    </button>
                  )
                )}
              </div>
            )}
          </div>

          <div className="chat-suggestions" role="group" aria-label={t('chat.suggestionsLabel')}>
            {SUGGESTIONS.map((key) => (
              <button key={key} type="button" className="chip" onClick={() => send(t(key))} disabled={pending}>
                {t(key)}
              </button>
            ))}
          </div>

          <form className="chat-form" onSubmit={onSubmit}>
            <label htmlFor={inputId} className="visually-hidden">
              {t('chat.inputLabel')}
            </label>
            <textarea
              id={inputId}
              rows={2}
              maxLength={MAX_CHARS}
              value={draft}
              placeholder={t('chat.placeholder')}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={onKeyDown}
              aria-describedby={hintId}
            />
            <button type="submit" className="btn btn-primary" disabled={pending || !draft.trim()}>
              {t('chat.send')}
            </button>
          </form>
          <div className="chat-foot">
            <p id={hintId} className="field-hint">
              {t('chat.enterHint')}
            </p>
            <p className="chat-note">{t('chat.privacy')}</p>
            <p className="chat-note">{t('chat.disclaimer')}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

const TOOL_LABELS: Record<string, DictKey> = {
  get_engine_summary: 'tool.get_engine_summary',
  get_sensor_trend: 'tool.get_sensor_trend',
  estimate_rul: 'tool.estimate_rul',
  plan_inspection: 'tool.plan_inspection',
  get_model_error: 'tool.get_model_error',
};
