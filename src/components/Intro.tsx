import { useLang } from '../i18n/LanguageProvider.tsx';
import { modelData } from '../data.ts';

/** Hero: headline, lead, four real numbers from the model run, and the simulated-data note. */
export function Intro() {
  const { t, num } = useLang();
  const { test, testPlan, model } = modelData;
  const kpis = [
    { value: num(test.n), label: t('kpi.engines') },
    { value: num(test.mae, 1), label: t('kpi.mae') },
    { value: `${testPlan.lateCount}/${testPlan.n}`, label: t('kpi.late') },
    { value: num(model.sensors.length), label: t('kpi.sensors') },
  ];
  return (
    <section className="hero" aria-labelledby="intro-title">
      <div className="container">
        <p className="eyebrow">{t('hero.eyebrow')}</p>
        <h1 id="intro-title">{t('intro.title')}</h1>
        <p className="lead">{t('intro.lead')}</p>
        <div className="kpis">
          {kpis.map((k) => (
            <div key={k.label} className="kpi">
              <div className="kpi-value">{k.value}</div>
              <div className="kpi-label">{k.label}</div>
            </div>
          ))}
        </div>
        <p className="note-inline" role="note">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path fill="currentColor" d="M12 2 1 21h22L12 2zm1 15h-2v2h2v-2zm0-7h-2v5h2v-5z" />
          </svg>
          <span>
            <strong>{t('notice.title')}.</strong> {t('notice.body')}
          </span>
        </p>
      </div>
    </section>
  );
}
