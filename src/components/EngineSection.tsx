import { useLang } from '../i18n/LanguageProvider.tsx';
import { ENGINE_COUNT, modelData } from '../data.ts';
import { SOURCE } from '../config.ts';
import { EnginePicker } from './EnginePicker.tsx';
import { Decision, EngineStats } from './Results.tsx';
import { SensorTrend } from './SensorTrend.tsx';
import { Feedback } from './Feedback.tsx';

/** The product shown as one app panel: source, how it works, picker, numbers, chart and decision. */
export function EngineSection({ engineId, onChange }: { engineId: number; onChange: (id: number) => void }) {
  const { t, num } = useLang();
  return (
    <section className="section" id="engine" aria-labelledby="engine-title">
      <div className="container">
        <div className="section-head">
          <h2 id="engine-title">{t('engine.sectionTitle')}</h2>
          <p className="section-lead">{t('engine.lead', { max: ENGINE_COUNT })}</p>
        </div>
        <div className="panel">
          <div className="panel-bar">
            <span>{t('panel.source')}</span>
            <a href={SOURCE.datasetUrl} target="_blank" rel="noreferrer">
              {t('panel.sourceLink')}
            </a>
          </div>
          <p className="flow">
            <span className="visually-hidden">{t('panel.flowLabel')}: </span>
            <span>{t('panel.flow1')}</span>
            <span className="flow-arrow" aria-hidden="true">→</span>
            <span>{t('panel.flow2')}</span>
            <span className="flow-arrow" aria-hidden="true">→</span>
            <span>{t('panel.flow3', { margin: num(modelData.margin.value) })}</span>
          </p>
          <div className="panel-controls">
            <EnginePicker engineId={engineId} onChange={onChange} />
          </div>
          <EngineStats engineId={engineId} />
          <div className="panel-split">
            <div className="panel-cell">
              <SensorTrend engineId={engineId} />
            </div>
            <div className="panel-cell">
              <Decision engineId={engineId} />
            </div>
          </div>
          <Feedback engineId={engineId} />
        </div>
      </div>
    </section>
  );
}
