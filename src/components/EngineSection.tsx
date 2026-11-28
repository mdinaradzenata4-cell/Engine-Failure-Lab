import { useLang } from '../i18n/LanguageProvider.tsx';
import { EnginePicker } from './EnginePicker.tsx';
import { Results } from './Results.tsx';
import { SensorTrend } from './SensorTrend.tsx';

export function EngineSection({ engineId, onChange }: { engineId: number; onChange: (id: number) => void }) {
  const { t } = useLang();
  return (
    <section className="section" id="engine" aria-labelledby="engine-title">
      <div className="container">
        <h2 id="engine-title">{t('engine.sectionTitle')}</h2>
        <div className="engine-layout">
          <div className="card">
            <EnginePicker engineId={engineId} onChange={onChange} />
            <Results engineId={engineId} />
          </div>
          <div className="card chart-card">
            <SensorTrend engineId={engineId} />
          </div>
        </div>
      </div>
    </section>
  );
}
