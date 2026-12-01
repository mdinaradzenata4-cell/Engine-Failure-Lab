import { useLang } from '../i18n/LanguageProvider.tsx';
import { modelData } from '../data.ts';
import { PLAN_ASSUMPTIONS } from '../../shared/planner.ts';

export function About() {
  const { t, num } = useLang();
  const { facts, model, margin } = modelData;
  const chosen = margin.candidates.find((c) => c.multiplier === margin.multiplier)!;
  const common = {
    trainEngines: facts.trainEngines,
    testEngines: facts.testEngines,
    cap: model.cap,
    window: model.window,
  };

  return (
    <section className="section" id="about" aria-labelledby="about-title">
      <div className="container">
        <h2 id="about-title">{t('about.title')}</h2>
        <div className="prose-grid">
          <article className="prose-block">
            <h3>{t('about.data.title')}</h3>
            <p>
              {t('about.data.body', {
                ...common,
                trainRows: num(facts.trainRows),
                testRows: num(facts.testRows),
              })}
            </p>
          </article>
          <article className="prose-block">
            <h3>{t('about.sensors.title')}</h3>
            <p>{t('about.sensors.body', { count: model.sensors.length, dropped: facts.droppedSensors.join(', ') })}</p>
          </article>
          <article className="prose-block">
            <h3>{t('about.model.title')}</h3>
            <p>{t('about.model.body', common)}</p>
          </article>
          <article className="prose-block">
            <h3>{t('about.eval.title')}</h3>
            <p>{t('about.eval.body', common)}</p>
          </article>
          <article className="prose-block prose-wide">
            <h3>{t('about.plan.title')}</h3>
            <ul>
              <li>
                {t('about.plan.margin', {
                  valRmse: num(margin.validationRmse, 1),
                  mult: num(margin.multiplier, 1),
                  margin: num(margin.value, 1),
                  target: num(margin.onTimeTarget * 100),
                  valShare: num(chosen.onTimeShare * 100, 1),
                })}
              </li>
              <li>{t('about.plan.safe')}</li>
              <li>
                {t('about.plan.urgency', {
                  urgent: PLAN_ASSUMPTIONS.urgentMaxCycles,
                  soon: PLAN_ASSUMPTIONS.soonMaxCycles,
                })}
              </li>
              <li>{t('about.plan.cycle')}</li>
            </ul>
            <p className="assumption">{t('about.plan.assumption')}</p>
            <p className="transparency">{t('about.plan.revisited')}</p>
          </article>
          <article className="prose-block prose-wide">
            <h3>{t('about.limits.title')}</h3>
            <ul>
              <li>{t('about.limits.1')}</li>
              <li>{t('about.limits.2')}</li>
              <li>{t('about.limits.3')}</li>
              <li>{t('about.limits.4')}</li>
              <li>{t('about.limits.5')}</li>
            </ul>
          </article>
        </div>
      </div>
    </section>
  );
}
