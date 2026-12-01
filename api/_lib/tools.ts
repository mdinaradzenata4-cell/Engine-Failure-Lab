// The agent's five tools. Provider-neutral: plain JSON-Schema parameters and a
// run() that returns JSON. Every number comes from the processed NASA data and
// the same shared model/planner code the web page uses.
import { estimateRul } from '../../shared/model.js';
import { planInspection, PLAN_ASSUMPTIONS } from '../../shared/planner.js';
import { sensorInfo } from '../../shared/sensors.js';
import { getEngines, getModel } from './data.js';

export interface JsonSchema {
  type: 'object' | 'string' | 'integer' | 'number';
  description?: string;
  properties?: Record<string, JsonSchema>;
  required?: string[];
}

export interface Tool {
  name: string;
  description: string;
  parameters: JsonSchema;
  run: (args: Record<string, unknown>) => unknown;
}

const DATA_NOTE =
  'Simulated NASA C-MAPSS FD001 data and a simple baseline linear model. Not a certified maintenance tool.';
const round = (x: number, d = 1) => Math.round(x * 10 ** d) / 10 ** d;

const engineIdParam: JsonSchema = {
  type: 'integer',
  description: 'Test engine number, 1 to 100. Use the currently selected engine if the user does not name one.',
};

type EngineArg = { ok: true; id: number; values: number[][] } | { ok: false; error: string };

function engineArg(args: Record<string, unknown>): EngineArg {
  const count = getModel().engines.length;
  const id = Number(args.engine_id);
  const engine = Number.isInteger(id) ? getEngines().engines.find((e) => e.id === id) : undefined;
  if (!engine) {
    return { ok: false, error: `Invalid engine_id ${JSON.stringify(args.engine_id)}. Valid test engines are 1 to ${count}.` };
  }
  return { ok: true, id, values: engine.values };
}

/** Runs the model on the engine's sensor data (last-5-cycle average). */
function computeEstimate(id: number, values: number[][]) {
  const m = getModel();
  const lastCycle = values[0].length;
  const estimatedRul = round(estimateRul(m.model, values));
  const trueRul = m.engines[id - 1].trueRul;
  return { lastCycle, estimatedRul, trueRul };
}

function linearSlope(ys: number[]): number {
  const n = ys.length;
  const mx = (n + 1) / 2;
  const my = ys.reduce((s, y) => s + y, 0) / n;
  let num = 0;
  let den = 0;
  ys.forEach((y, i) => {
    num += (i + 1 - mx) * (y - my);
    den += (i + 1 - mx) ** 2;
  });
  return den ? num / den : 0;
}

const mean = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;

export const TOOLS: Tool[] = [
  {
    name: 'get_engine_summary',
    description:
      'Basic facts about one test engine: how many cycles were observed, the true remaining life published by NASA, the true failure cycle, and which sensors are available.',
    parameters: { type: 'object', properties: { engine_id: engineIdParam }, required: ['engine_id'] },
    run(args) {
      const e = engineArg(args);
      if (!e.ok) return { error: e.error };
      const m = getModel();
      const rec = m.engines[e.id - 1];
      return {
        engine_id: e.id,
        dataset:
          'NASA C-MAPSS FD001 test set: simulated turbofan engines, one operating condition (sea level), one fault mode (high-pressure compressor degradation).',
        cycles_observed: rec.lastCycle,
        last_observed_cycle: rec.lastCycle,
        true_rul_at_last_cycle: rec.trueRul,
        true_rul_source: "NASA's published ground truth file RUL_FD001.txt",
        true_failure_cycle: rec.lastCycle + rec.trueRul,
        informative_sensors: m.model.sensors.map((id) => {
          const s = sensorInfo(id)!;
          return { id, symbol: s.symbol, description: s.description, unit: s.unit || 'dimensionless' };
        }),
        sensor_names_note: 'Sensor names follow Table 2 of Saxena et al. (2008) by assumption; the data files do not name them.',
        note: DATA_NOTE,
      };
    },
  },
  {
    name: 'get_sensor_trend',
    description:
      'How one sensor changed over an engine’s observed cycles: first/last readings, early vs late averages, linear trend, a smoothed series, and the sensor’s weight in the model.',
    parameters: {
      type: 'object',
      properties: {
        engine_id: engineIdParam,
        sensor: {
          type: 'string',
          description:
            'Sensor id (s2, s3, s4, s7, s8, s9, s11, s12, s13, s14, s15, s17, s20, s21) or symbol (e.g. Ps30, T50).',
        },
      },
      required: ['engine_id', 'sensor'],
    },
    run(args) {
      const e = engineArg(args);
      if (!e.ok) return { error: e.error };
      const m = getModel();
      const key = String(args.sensor ?? '').trim().toLowerCase();
      const idx = m.model.sensors.findIndex((id) => id === key || sensorInfo(id)!.symbol.toLowerCase() === key);
      if (idx < 0) {
        return {
          error: `Unknown or unused sensor ${JSON.stringify(args.sensor)}.`,
          available: m.model.sensors.map((id) => `${id} (${sensorInfo(id)!.symbol})`),
        };
      }
      const id = m.model.sensors[idx];
      const info = sensorInfo(id)!;
      const ys = e.values[idx];
      const n = ys.length;
      const k = Math.min(10, n);
      const smooth = ys.map((_, i) => mean(ys.slice(Math.max(0, i - 9), i + 1)));
      const step = Math.max(1, Math.ceil(n / 20));
      const sampled = smooth
        .map((v, i) => ({ cycle: i + 1, value: round(v, 4) }))
        .filter((_, i) => i % step === 0 || i === n - 1);
      const weight = m.model.weights[idx];
      return {
        engine_id: e.id,
        sensor: { id, symbol: info.symbol, description: info.description, unit: info.unit || 'dimensionless' },
        cycles_observed: n,
        first_reading: ys[0],
        last_reading: ys[n - 1],
        min: Math.min(...ys),
        max: Math.max(...ys),
        mean_first_10_cycles: round(mean(ys.slice(0, k)), 4),
        mean_last_10_cycles: round(mean(ys.slice(n - k)), 4),
        change_early_to_late: round(mean(ys.slice(n - k)) - mean(ys.slice(0, k)), 4),
        linear_trend_per_100_cycles: round(linearSlope(ys) * 100, 4),
        smoothed_series_10_cycle_moving_average: sampled,
        model_weight_on_standardized_value: round(weight, 3),
        model_weight_meaning:
          weight < 0
            ? 'Negative: in this model, higher readings of this sensor lower the estimated remaining life.'
            : 'Positive: in this model, higher readings of this sensor raise the estimated remaining life.',
        note: 'Readings are noisy by design (the simulation adds sensor noise). ' + DATA_NOTE,
      };
    },
  },
  {
    name: 'estimate_rul',
    description:
      'Run the baseline model on an engine’s sensor data and return the estimated remaining useful life (cycles), with the true value and the error for comparison.',
    parameters: { type: 'object', properties: { engine_id: engineIdParam }, required: ['engine_id'] },
    run(args) {
      const e = engineArg(args);
      if (!e.ok) return { error: e.error };
      const m = getModel();
      const { lastCycle, estimatedRul, trueRul } = computeEstimate(e.id, e.values);
      return {
        engine_id: e.id,
        estimated_rul_cycles: estimatedRul,
        at_cycle: lastCycle,
        method: `Linear regression on ${m.model.sensors.length} standardized sensors, trained on 100 run-to-failure training engines with the target capped at ${m.model.cap} cycles; the estimate averages the last ${m.model.window} cycles and is clipped to 0..${m.model.cap}.`,
        true_rul_cycles: trueRul,
        error_cycles_estimate_minus_true: round(estimatedRul - trueRul),
        error_meaning: 'Positive = overestimate (risky, late side); negative = underestimate (cautious, early side).',
        model_test_error: { mae_cycles: round(m.test.mae, 2), rmse_cycles: round(m.test.rmse, 2), test_engines: m.test.n },
        cap_limitation: `Engines with more than ${m.model.cap} cycles left are underestimated because of the cap.`,
        note: DATA_NOTE,
      };
    },
  },
  {
    name: 'plan_inspection',
    description:
      'Deterministic inspection plan for an engine: urgency (urgent / soon / routine) and the suggested inspection cycle, using the model estimate minus a safety margin. Also checks the plan against the true failure cycle.',
    parameters: { type: 'object', properties: { engine_id: engineIdParam }, required: ['engine_id'] },
    run(args) {
      const e = engineArg(args);
      if (!e.ok) return { error: e.error };
      const m = getModel();
      const { lastCycle, estimatedRul, trueRul } = computeEstimate(e.id, e.values);
      const plan = planInspection(estimatedRul, m.margin.value, lastCycle);
      const failureCycle = lastCycle + trueRul;
      return {
        engine_id: e.id,
        estimated_rul_cycles: estimatedRul,
        safety_margin_cycles: plan.marginCycles,
        margin_rule: `Validation RMSE ${round(m.margin.validationRmse, 2)} × ${m.margin.multiplier}: the smallest multiplier of 1, 1.5, 2, 2.5, 3 with at least ${m.margin.onTimeTarget * 100}% of validation inspections before failure. Chosen on validation data only.`,
        safe_rul_cycles: plan.safeRulCycles,
        urgency: plan.urgency,
        thresholds_assumed: {
          urgent_if_safe_rul_at_most: PLAN_ASSUMPTIONS.urgentMaxCycles,
          soon_if_safe_rul_at_most: PLAN_ASSUMPTIONS.soonMaxCycles,
          otherwise: 'routine',
        },
        last_observed_cycle: lastCycle,
        inspect_by_cycle: plan.inspectByCycle,
        truth_check: {
          true_rul_cycles: trueRul,
          true_failure_cycle: failureCycle,
          inspection_before_failure: plan.inspectByCycle < failureCycle,
          cycles_between_inspection_and_failure: failureCycle - plan.inspectByCycle,
        },
        assumptions_note:
          'The thresholds and the margin rule are simple assumptions chosen for this demo; no aviation or maintenance standard defines them. The trade-off between extra inspections and missed failures was not measured.',
        note: DATA_NOTE,
      };
    },
  },
  {
    name: 'get_model_error',
    description:
      'Accuracy of the baseline model on all 100 test engines (MAE, RMSE), how many suggested inspections were too late, the urgency split, and how the safety margin was chosen.',
    parameters: { type: 'object', properties: {} },
    run() {
      const m = getModel();
      return {
        test: {
          engines: m.test.n,
          mae_cycles: round(m.test.mae, 2),
          rmse_cycles: round(m.test.rmse, 2),
          inspections_at_or_after_true_failure: m.testPlan.lateCount,
          urgency_split: m.testPlan.urgencySplit,
          measured: 'once, after all settings were fixed',
        },
        safety_margin: {
          value_cycles: round(m.margin.value, 1),
          rule: `validation RMSE ${round(m.margin.validationRmse, 2)} × ${m.margin.multiplier}`,
          validation_on_time_share_by_multiplier: m.margin.candidates.map((c) => ({
            multiplier: c.multiplier,
            on_time_share: c.onTimeShare,
          })),
          history:
            'A first version used the test RMSE as the margin; the first test run showed inspections often too late. The margin was revisited and the final value was selected on validation data only.',
        },
        validation_variants_extra_info: m.validation.variants,
        fixed_in_advance: `Cap ${m.model.cap} cycles and ${m.model.window}-cycle averaging were fixed before any test result.`,
        note: DATA_NOTE,
      };
    },
  },
];
