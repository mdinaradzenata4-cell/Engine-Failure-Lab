import { useLang } from '../i18n/LanguageProvider.tsx';
import { engineResult, modelData } from '../data.ts';
import { PLAN_ASSUMPTIONS } from '../../shared/planner.ts';
import { UrgencyBadge } from './UrgencyBadge.tsx';

/** The selected engine's numbers, separated by hairlines (no cards). */
export function EngineStats({ engineId }: { engineId: number }) {
  const { t, num } = useLang();
  const r = engineResult(engineId);
  if (!r) return null; // the picker never passes an invalid id

  const { plan } = r;
  const signed = (x: number) => (x > 0 ? '+' : '') + num(x, 1);
  const errorText = r.error > 0 ? t('results.errorOver') : r.error < 0 ? t('results.errorUnder') : t('results.errorExact');

  return (
    <div>
      <div className="stats-head" aria-live="polite">
        <h3>{t('results.title', { id: r.id })}</h3>
        <span className="muted">{t('results.observed', { n: r.lastCycle })}</span>
      </div>
      <dl className="stat-strip stat-strip-5">
        <div className="stat">
          <dt>{t('results.estimated')}</dt>
          <dd className="stat-value">{t('common.cycles', { n: num(r.estimatedRul, 1) })}</dd>
          <dd className="stat-note">{t('results.estimatedNote', { cycle: r.lastCycle, window: modelData.model.window })}</dd>
        </div>
        <div className="stat">
          <dt>{t('results.true')}</dt>
          <dd className="stat-value">{t('common.cycles', { n: num(r.trueRul) })}</dd>
          <dd className="stat-note">{t('results.trueNote')}</dd>
        </div>
        <div className="stat">
          <dt>{t('results.error')}</dt>
          <dd className="stat-value">{t('common.cycles', { n: signed(r.error) })}</dd>
          <dd className="stat-note">{errorText}</dd>
        </div>
        <div className="stat">
          <dt>{t('results.urgency')}</dt>
          <dd className="stat-value">
            <UrgencyBadge urgency={plan.urgency} large />
          </dd>
        </div>
        <div className="stat">
          <dt>{t('results.inspect')}</dt>
          <dd className="stat-value">
            {plan.safeRulCycles === 0
              ? t('results.inspectNow', { cycle: plan.inspectByCycle })
              : t('results.inspectBy', { cycle: plan.inspectByCycle })}
          </dd>
          <dd className="stat-note">{t('results.inspectNote', { n: plan.safeRulCycles, last: r.lastCycle })}</dd>
        </div>
      </dl>
    </div>
  );
}

/** How the urgency was decided, and the check against NASA's true failure cycle. */
export function Decision({ engineId }: { engineId: number }) {
  const { t, num } = useLang();
  const r = engineResult(engineId);
  if (!r) return null;
  const { plan } = r;

  return (
    <div className="decision">
      <h3>{t('decision.title')}</h3>
      <p>
        {t('results.urgencyNote', {
          safe: plan.safeRulCycles,
          est: num(r.estimatedRul, 1),
          margin: num(plan.marginCycles, 1),
          urgent: PLAN_ASSUMPTIONS.urgentMaxCycles,
          soon: PLAN_ASSUMPTIONS.soonMaxCycles,
        })}
      </p>
      <div className={`truth-check ${r.inspectionBeforeFailure ? 'ok' : 'late'}`}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="currentColor"
            d={
              r.inspectionBeforeFailure
                ? 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1.5 14.5-4-4 1.4-1.4 2.6 2.6 5.6-5.6 1.4 1.4-7 7z'
                : 'M12 2 1 21h22L12 2zm1 15h-2v2h2v-2zm0-7h-2v5h2v-5z'
            }
          />
        </svg>
        <div>
          <strong>{t('results.check')}: </strong>
          {r.inspectionBeforeFailure
            ? t('results.checkOk', { n: r.failureCycle - plan.inspectByCycle, fail: r.failureCycle })
            : t('results.checkLate', { fail: r.failureCycle })}
          <span className="truth-note">{t('results.checkNote')}</span>
        </div>
      </div>
    </div>
  );
}
