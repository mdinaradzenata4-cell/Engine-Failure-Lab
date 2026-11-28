import { useEffect, useId, useState, type FormEvent } from 'react';
import { useLang } from '../i18n/LanguageProvider.tsx';
import { ENGINE_COUNT } from '../data.ts';

/** Parse user input strictly: a whole number from 1 to ENGINE_COUNT, else null. */
export function parseEngineId(input: string): number | null {
  const s = input.trim();
  if (!/^\d+$/.test(s)) return null;
  const n = Number(s);
  return n >= 1 && n <= ENGINE_COUNT ? n : null;
}

interface Props {
  engineId: number;
  onChange: (id: number) => void;
}

export function EnginePicker({ engineId, onChange }: Props) {
  const { t } = useLang();
  const [text, setText] = useState(String(engineId));
  const [invalid, setInvalid] = useState(false);
  const inputId = useId();
  const errorId = useId();
  const hintId = useId();

  // Keep the box in sync when the engine changes elsewhere (prev/next, chart click).
  useEffect(() => {
    setText(String(engineId));
    setInvalid(false);
  }, [engineId]);

  function submit(e: FormEvent) {
    e.preventDefault();
    const id = parseEngineId(text);
    if (id === null) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    onChange(id);
  }

  return (
    <form className="picker" onSubmit={submit} noValidate>
      <label htmlFor={inputId}>{t('picker.label', { max: ENGINE_COUNT })}</label>
      <div className="picker-row">
        <button
          type="button"
          className="btn btn-icon"
          aria-label={t('picker.prev')}
          title={t('picker.prev')}
          disabled={engineId <= 1}
          onClick={() => onChange(engineId - 1)}
        >
          <span aria-hidden="true">←</span>
        </button>
        <input
          id={inputId}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-invalid={invalid}
          aria-describedby={invalid ? `${errorId} ${hintId}` : hintId}
        />
        <button
          type="button"
          className="btn btn-icon"
          aria-label={t('picker.next')}
          title={t('picker.next')}
          disabled={engineId >= ENGINE_COUNT}
          onClick={() => onChange(engineId + 1)}
        >
          <span aria-hidden="true">→</span>
        </button>
        <button type="submit" className="btn btn-primary">
          {t('picker.submit')}
        </button>
      </div>
      <p id={errorId} className="field-error" role="alert">
        {invalid ? t('picker.error', { max: ENGINE_COUNT }) : ''}
      </p>
      <p id={hintId} className="field-hint">
        {t('picker.hint', { max: ENGINE_COUNT })}
      </p>
    </form>
  );
}
