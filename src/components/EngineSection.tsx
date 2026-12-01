import { useLang } from '../i18n/LanguageProvider.tsx';
import { ENGINE_COUNT, modelData } from '../data.ts';
import { SOURCE } from '../config.ts';
import { EnginePicker } from './EnginePicker.tsx';
import { EngineDetails, EngineSummary } from './Results.tsx';
import { SensorTrend } from './SensorTrend.tsx';
import { Feedback } from './Feedback.tsx';

/** The product as a dashboard: toolbar, chart with a status column, detail figures, feedback. */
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
          <div className="app-toolbar">
            <EnginePicker engineId={engineId} onChange={onChange} />
            <div className="app-source">
              <span>
                {t('panel.source')} ·{' '}
                <a href={SOURCE.datasetUrl} target="_blank" rel="noreferrer">
                  {t('panel.sourceLink')}
                </a>
              </span>
              <p className="flow">
                <span className="visually-hidden">{t('panel.flowLabel')}: </span>
                <span>{t('panel.flow1')}</span>
                <span className="flow-arrow" aria-hidden="true">→</span>
                <span>{t('panel.flow2')}</span>
                <span className="flow-arrow" aria-hidden="true">→</span>
                <span>{t('panel.flow3', { margin: num(modelData.margin.value) })}</span>
              </p>
            </div>
          </div>
          <div className="app-grid">
            <div className="app-main">
              <SensorTrend engineId={engineId} />
            </div>
            <aside className="app-side" aria-label={t('decision.title')}>
              <EngineSummary engineId={engineId} />
            </aside>
          </div>
          <EngineDetails engineId={engineId} />
          <Feedback engineId={engineId} />
        </div>
      </div>
    </section>
  );
}
