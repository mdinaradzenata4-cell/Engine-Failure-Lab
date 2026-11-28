// Small, always-needed data (≈8 KB) is imported directly. The large per-cycle
// sensor file (≈1.3 MB) is loaded lazily, only when a chart needs it.
import { useCallback, useEffect, useState } from 'react';
import modelJson from '../shared/data/model.json';
import type { LinearModel } from '../shared/model.ts';
import { planInspection, type InspectionPlan } from '../shared/planner.ts';

export const modelData = modelJson as typeof modelJson & { model: LinearModel };
export const ENGINE_COUNT = modelData.engines.length;

export type EngineResult = (typeof modelData.engines)[number] & {
  plan: InspectionPlan;
  error: number; // estimate − true
  failureCycle: number;
  inspectionBeforeFailure: boolean;
};

/** Model results + inspection plan for one test engine (id 1..100), or null if invalid. */
export function engineResult(id: number): EngineResult | null {
  const e = modelData.engines.find((x) => x.id === id);
  if (!e) return null;
  const plan = planInspection(e.estimatedRul, modelData.margin.value, e.lastCycle);
  const failureCycle = e.lastCycle + e.trueRul;
  return {
    ...e,
    plan,
    error: e.estimatedRul - e.trueRul,
    failureCycle,
    inspectionBeforeFailure: plan.inspectByCycle < failureCycle,
  };
}

export const ALL_RESULTS: EngineResult[] = modelData.engines.map((e) => engineResult(e.id)!);

// ---- Lazy per-cycle sensor data ---------------------------------------------
export interface EnginesFile {
  sensors: string[];
  engines: { id: number; values: number[][] }[];
}

let enginesPromise: Promise<EnginesFile> | null = null;
function loadEngines(): Promise<EnginesFile> {
  enginesPromise ??= import('../shared/data/test-engines.json')
    .then((m) => m.default as unknown as EnginesFile)
    .catch((err) => {
      enginesPromise = null; // allow a retry
      throw err;
    });
  return enginesPromise;
}

type LoadState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: EnginesFile };

export function useEngineData(): LoadState & { retry: () => void } {
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    loadEngines().then(
      (data) => alive && setState({ status: 'ready', data }),
      () => alive && setState({ status: 'error' }),
    );
    return () => {
      alive = false;
    };
  }, [attempt]);
  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((a) => a + 1);
  }, []);
  return { ...state, retry };
}
