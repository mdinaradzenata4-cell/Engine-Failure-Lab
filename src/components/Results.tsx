import { useLang } from '../i18n/LanguageProvider.tsx';
import { engineResult, modelData } from '../data.ts';
import { PLAN_ASSUMPTIONS } from '../../shared/planner.ts';
import { UrgencyBadge } from './UrgencyBadge.tsx';

/** Status column for the selected engine: estimate, urgency, inspection cycle, check against the truth. */
export function EngineSummary({ engineId }: { engineId: number }) {
  const { t, num } = useLang();
  const r = engineResult(engineId);
  if (!r) return null; // the picker never passes an invalid id
  const { plan } = r;

  return (
    <>
      <div className="summary-head" aria-live="polite">
        <h3>{t('results.title', { id: r.id })}</h3>
        <span className="muted">{t('results.observed', { n: r.lastCycle })}</span>
      </div>
      <div className="summary-big">
        <span className="summary-label">{t('results.estimated')}</span>
        <span className="summary-value">
          {num(r.estimatedRul, 1)}
          <span className="summary-unit">{t('common.cyclesUnit')}</span>
        </span>
      </div>
      <div className="summary-big">
        <span className="summary-label">{t('results.inspect')}</span>
        <div className="summary-row">
          <UrgencyBadge urgency={plan.urgency} large />
          <span className="summary-inspect">
            {plan.safeRulCycles === 0
              ? t('results.inspectNow', { cycle: plan.inspectByCycle })
              : t('results.inspectBy', { cycle: plan.inspectByCycle })}
          </span>
        </div>
      </div>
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
      <p className="summary-note">
        {t('results.thresholdsNote', { urgent: PLAN_ASSUMPTIONS.urgentMaxCycles, soon: PLAN_ASSUMPTIONS.soonMaxCycles })}
      </p>
    </>
  );
}

/** Supporting numbers for the selected engine, separated by hairlines. */
export function EngineDetails({ engineId }: { engineId: number }) {
  const { t, num } = useLang();
  const r = engineResult(engineId);
  if (!r) return null;
  const signed = (x: number) => (x > 0 ? '+' : '') + num(x, 1);
  const errorText = r.error > 0 ? t('results.errorOver') : r.error < 0 ? t('results.errorUnder') : t('results.errorExact');

  return (
    <dl className="stat-strip stat-strip-4">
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
        <dt>{t('results.safe')}</dt>
        <dd className="stat-value">{t('common.cycles', { n: r.plan.safeRulCycles })}</dd>
        <dd className="stat-note">{t('results.safeNote', { margin: num(r.plan.marginCycles) })}</dd>
      </div>
      <div className="stat">
        <dt>{t('results.lastCycle')}</dt>
        <dd className="stat-value">{num(r.lastCycle)}</dd>
        <dd className="stat-note">{t('results.estimatedNote', { cycle: r.lastCycle, window: modelData.model.window })}</dd>
      </div>
    </dl>
  );
}
