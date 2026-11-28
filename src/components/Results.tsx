import { useLang } from '../i18n/LanguageProvider.tsx';
import { engineResult, modelData } from '../data.ts';
import { PLAN_ASSUMPTIONS } from '../../shared/planner.ts';
import { UrgencyBadge } from './UrgencyBadge.tsx';

export function Results({ engineId }: { engineId: number }) {
  const { t, num } = useLang();
  const r = engineResult(engineId);
  if (!r) return null; // the picker never passes an invalid id

  const { plan } = r;
  const signed = (x: number) => (x > 0 ? '+' : '') + num(x, 1);
  const errorText = r.error > 0 ? t('results.errorOver') : r.error < 0 ? t('results.errorUnder') : t('results.errorExact');

  return (
    <div className="results">
      <div className="results-head" aria-live="polite">
        <h3>{t('results.title', { id: r.id })}</h3>
        <span className="muted">{t('results.observed', { n: r.lastCycle })}</span>
      </div>

      <div className="tiles">
        <div className="tile">
          <div className="tile-label">{t('results.estimated')}</div>
          <div className="tile-value">{t('common.cycles', { n: num(r.estimatedRul, 1) })}</div>
          <div className="tile-note">
            {t('results.estimatedNote', { cycle: r.lastCycle, window: modelData.model.window })}
          </div>
        </div>
        <div className="tile">
          <div className="tile-label">{t('results.true')}</div>
          <div className="tile-value">{t('common.cycles', { n: num(r.trueRul) })}</div>
          <div className="tile-note">{t('results.trueNote')}</div>
        </div>
        <div className="tile">
          <div className="tile-label">{t('results.error')}</div>
          <div className="tile-value">{t('common.cycles', { n: signed(r.error) })}</div>
          <div className="tile-note">{errorText}</div>
        </div>
      </div>

      <div className="plan-grid">
        <div className="tile tile-plan">
          <div className="tile-label">{t('results.urgency')}</div>
          <div className="tile-value">
            <UrgencyBadge urgency={plan.urgency} large />
          </div>
          <div className="tile-note">
            {t('results.urgencyNote', {
              safe: plan.safeRulCycles,
              est: num(r.estimatedRul, 1),
              margin: num(plan.marginCycles, 1),
              urgent: PLAN_ASSUMPTIONS.urgentMaxCycles,
              soon: PLAN_ASSUMPTIONS.soonMaxCycles,
            })}
          </div>
        </div>
        <div className="tile tile-plan">
          <div className="tile-label">{t('results.inspect')}</div>
          <div className="tile-value">
            {plan.safeRulCycles === 0
              ? t('results.inspectNow', { cycle: plan.inspectByCycle })
              : t('results.inspectBy', { cycle: plan.inspectByCycle })}
          </div>
          <div className="tile-note">{t('results.inspectNote', { n: plan.safeRulCycles, last: r.lastCycle })}</div>
        </div>
      </div>

      <div className={`truth-check ${r.inspectionBeforeFailure ? 'ok' : 'late'}`}>
        <strong>{t('results.check')}: </strong>
        {r.inspectionBeforeFailure
          ? t('results.checkOk', { n: r.failureCycle - plan.inspectByCycle, fail: r.failureCycle })
          : t('results.checkLate', { fail: r.failureCycle })}
        <span className="truth-note">{t('results.checkNote')}</span>
      </div>
    </div>
  );
}
