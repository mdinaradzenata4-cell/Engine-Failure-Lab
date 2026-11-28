// Deterministic inspection planning. The thresholds below are simple
// ASSUMPTIONS for this demo, not aviation or maintenance standards.

export const PLAN_ASSUMPTIONS = {
  /** Safe RUL at or below this many cycles -> "urgent". */
  urgentMaxCycles: 15,
  /** Safe RUL at or below this many cycles -> "soon". Above -> "routine". */
  soonMaxCycles: 50,
} as const;

export type Urgency = 'urgent' | 'soon' | 'routine';

export interface InspectionPlan {
  urgency: Urgency;
  /** Estimated RUL minus the safety margin, floored, never below 0. */
  safeRulCycles: number;
  /** Safety margin used (validation RMSE x multiplier chosen on validation). */
  marginCycles: number;
  /** Cycle number by which the inspection should happen. */
  inspectByCycle: number;
}

/**
 * @param estimatedRul  model estimate of remaining cycles
 * @param margin        safety margin in cycles (validation RMSE x multiplier)
 * @param lastCycle     last observed cycle of the engine
 */
export function planInspection(estimatedRul: number, margin: number, lastCycle: number): InspectionPlan {
  const safeRulCycles = Math.max(0, Math.floor(estimatedRul - margin));
  const urgency: Urgency =
    safeRulCycles <= PLAN_ASSUMPTIONS.urgentMaxCycles
      ? 'urgent'
      : safeRulCycles <= PLAN_ASSUMPTIONS.soonMaxCycles
        ? 'soon'
        : 'routine';
  return {
    urgency,
    safeRulCycles,
    marginCycles: Math.round(margin * 10) / 10,
    inspectByCycle: lastCycle + safeRulCycles,
  };
}
