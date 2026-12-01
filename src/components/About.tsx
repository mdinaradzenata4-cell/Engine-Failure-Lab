import { useLang } from '../i18n/LanguageProvider.tsx';
import { modelData } from '../data.ts';
import { PLAN_ASSUMPTIONS } from '../../shared/planner.ts';
import { UrgencyBadge } from './UrgencyBadge.tsx';

const ALL_SENSORS = Array.from({ length: 21 }, (_, i) => `s${i + 1}`);

/** Training target vs true remaining life: the target follows the true value and stays flat at the cap. */
function CapChart({ cap }: { cap: number }) {
  const life = cap * 2;
  const x = (cycle: number) => 8 + (cycle / life) * 224;
  const y = (rul: number) => 100 - (rul / life) * 90;
  return (
    <svg className="cap-chart" viewBox="0 0 240 118" aria-hidden="true">
      <line className="cap-axis" x1="8" y1="100" x2="232" y2="100" />
      <line className="cap-true" x1={x(0)} y1={y(life)} x2={x(life)} y2={y(0)} />
      <polyline className="cap-target" points={`${x(0)},${y(cap)} ${x(life - cap)},${y(cap)} ${x(life)},${y(0)}`} />
      <text className="cap-text" x={x(0)} y={y(cap) - 6}>
        {cap}
      </text>
    </svg>
  );
}

export function About() {
  const { t, num } = useLang();
  const { facts, model, margin } = modelData;
  const chosen = margin.candidates.find((c) => c.multiplier === margin.multiplier)!;
  const { urgentMaxCycles: urgent, soonMaxCycles: soon } = PLAN_ASSUMPTIONS;
  const used = new Set(model.sensors);
  const validationEngines = facts.trainEngines / 5;
  // The highest possible safe remaining life is the cap minus the margin.
  const maxSafe = Math.max(Math.floor(model.cap - margin.value), soon + 1);
  const pct = (v: number) => `${(v / maxSafe) * 100}%`;

  return (
    <section className="section" id="about" aria-labelledby="about-title">
      <div className="container">
        <h2 id="about-title">{t('about.title')}</h2>
        <div className="about-grid">
          <article className="about-card">
            <h3>{t('about.data.title')}</h3>
            <p className="about-value">
              {num(facts.trainEngines)} + {num(facts.testEngines)}
            </p>
            <p className="about-label">{t('about.data.label')}</p>
            <dl className="about-rows">
              <div>
                <dt>{t('about.data.train')}</dt>
                <dd>{t('about.data.rows', { rows: num(facts.trainRows) })}</dd>
              </div>
              <div>
                <dt>{t('about.data.test')}</dt>
                <dd>{t('about.data.rows', { rows: num(facts.testRows) })}</dd>
              </div>
            </dl>
            <p className="about-note">{t('about.data.note')}</p>
          </article>

          <article className="about-card">
            <h3>{t('about.sensors.title')}</h3>
            <p className="about-value">{num(model.sensors.length)}</p>
            <p className="about-label">{t('about.sensors.label', { total: ALL_SENSORS.length })}</p>
            <ul
              className="sensor-grid"
              role="img"
              aria-label={t('about.sensors.aria', {
                used: model.sensors.join(', '),
                dropped: facts.droppedSensors.join(', '),
              })}
            >
              {ALL_SENSORS.map((s) => (
                <li key={s} className={used.has(s) ? 'used' : 'dropped'}>
                  {s}
                </li>
              ))}
            </ul>
            <ul className="about-legend" aria-hidden="true">
              <li>
                <span className="swatch swatch-used" />
                {t('about.sensors.used')}
              </li>
              <li>
                <span className="swatch swatch-dropped" />
                {t('about.sensors.dropped')}
              </li>
            </ul>
            <p className="about-note">{t('about.sensors.note')}</p>
          </article>

          <article className="about-card">
            <h3>{t('about.model.title')}</h3>
            <p className="about-value about-value-text">{t('about.model.value')}</p>
            <p className="about-label">{t('about.model.label', { n: facts.trainEngines })}</p>
            <figure className="cap-figure" role="img" aria-label={t('about.model.chartAria', { cap: model.cap })}>
              <CapChart cap={model.cap} />
              <figcaption className="cap-axis-label" aria-hidden="true">
                {t('about.model.axis')}
              </figcaption>
            </figure>
            <ul className="about-legend" aria-hidden="true">
              <li>
                <span className="swatch swatch-line" />
                {t('about.model.target')}
              </li>
              <li>
                <span className="swatch swatch-dashed" />
                {t('about.model.true')}
              </li>
            </ul>
            <p className="about-note">{t('about.model.note', { cap: model.cap, window: model.window })}</p>
          </article>

          <article className="about-card">
            <h3>{t('about.eval.title')}</h3>
            <p className="about-value about-value-text">{t('about.eval.value')}</p>
            <p className="about-label">{t('about.eval.label', { n: facts.testEngines })}</p>
            <div className="split">
              <p className="split-title">{t('about.eval.train')}</p>
              <div className="split-bar" aria-hidden="true">
                <span className="split-fit" style={{ flexGrow: facts.trainEngines - validationEngines }} />
                <span className="split-val" style={{ flexGrow: validationEngines }} />
              </div>
              <p className="split-keys">
                <span>{t('about.eval.fit', { n: facts.trainEngines - validationEngines })}</span>
                <span>{t('about.eval.val', { n: validationEngines })}</span>
              </p>
            </div>
            <div className="split">
              <p className="split-title">{t('about.eval.test')}</p>
              <div className="split-bar" aria-hidden="true">
                <span className="split-val" style={{ flexGrow: 1 }} />
              </div>
              <p className="split-keys">
                <span>{t('about.eval.once', { n: facts.testEngines })}</span>
              </p>
            </div>
            <p className="about-note">{t('about.eval.note')}</p>
          </article>

          <article className="about-card about-rules">
            <h3>{t('about.plan.title')}</h3>
            <div className="formula">
              <div className="term">
                <span className="term-main">{t('about.plan.estimate')}</span>
                <span className="term-note">{t('about.plan.estimateNote')}</span>
              </div>
              <span className="op" aria-hidden="true">
                −
              </span>
              <div className="term term-margin">
                <span className="term-main">
                  <span className="term-number">{num(margin.value)}</span> {t('common.cyclesUnit')}
                </span>
                <span className="term-note">
                  {t('about.plan.margin')} · {t('about.plan.marginNote', { valRmse: num(margin.validationRmse, 1), mult: num(margin.multiplier, 1) })}
                </span>
              </div>
              <span className="op" aria-hidden="true">
                =
              </span>
              <div className="term">
                <span className="term-main">{t('about.plan.safe')}</span>
                <span className="term-note">{t('about.plan.safeNote')}</span>
              </div>
            </div>

            <div className="scale">
              <p className="split-title">{t('about.plan.scale')}</p>
              <div className="scale-bar" aria-hidden="true">
                <span className="seg-urgent" style={{ flexGrow: urgent }} />
                <span className="seg-soon" style={{ flexGrow: soon - urgent }} />
                <span className="seg-routine" style={{ flexGrow: maxSafe - soon }} />
              </div>
              <div className="scale-ticks" aria-hidden="true">
                <span style={{ left: '0%' }}>0</span>
                <span style={{ left: pct(urgent) }}>{urgent}</span>
                <span style={{ left: pct(soon) }}>{soon}</span>
                <span style={{ left: '100%' }}>{maxSafe}</span>
              </div>
              <ul className="scale-legend">
                <li>
                  <UrgencyBadge urgency="urgent" /> <span>≤ {urgent}</span>
                </li>
                <li>
                  <UrgencyBadge urgency="soon" /> <span>{urgent + 1}–{soon}</span>
                </li>
                <li>
                  <UrgencyBadge urgency="routine" /> <span>&gt; {soon}</span>
                </li>
              </ul>
            </div>

            <p className="inspect-by">{t('about.plan.inspectBy')}</p>
            <p className="about-note">
              {t('about.plan.why', {
                mult: num(margin.multiplier, 1),
                target: num(margin.onTimeTarget * 100),
                valShare: num(chosen.onTimeShare * 100, 1),
              })}{' '}
              {t('about.plan.assumption', { urgent, soon })}
            </p>
            <p className="note-inline" role="note">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path fill="currentColor" d="M12 2 1 21h22L12 2zm1 15h-2v2h2v-2zm0-7h-2v5h2v-5z" />
              </svg>
              <span>{t('about.plan.revisited')}</span>
            </p>
          </article>

          <article className="about-card about-limits">
            <h3>{t('about.limits.title')}</h3>
            <ul className="about-list">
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
