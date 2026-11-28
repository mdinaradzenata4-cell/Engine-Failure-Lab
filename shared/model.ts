// Simple baseline RUL model: linear regression on standardized sensor values.
// This file has no imports so it can be used by the browser app, the API
// function and the Node preprocessing script alike.

export interface LinearModel {
  /** Sensor ids used as inputs, e.g. "s2". */
  sensors: string[];
  /** Training mean and standard deviation of each sensor (for standardizing). */
  mean: number[];
  std: number[];
  /** One weight per sensor (on standardized values) plus an intercept. */
  weights: number[];
  intercept: number;
  /** RUL cap used for the training target; predictions are clipped to [0, cap]. */
  cap: number;
  /** Number of final cycles averaged to estimate an engine's RUL. */
  window: number;
}

/** Predict RUL for one cycle. `row[i]` is the value of `model.sensors[i]`. */
export function predictRow(model: LinearModel, row: number[]): number {
  let y = model.intercept;
  for (let i = 0; i < model.weights.length; i++) {
    y += model.weights[i] * ((row[i] - model.mean[i]) / model.std[i]);
  }
  return Math.min(model.cap, Math.max(0, y));
}

/**
 * Estimate RUL at the engine's last observed cycle by averaging the per-cycle
 * predictions over the last `model.window` cycles (fewer if the engine is shorter).
 * `columns[i][t]` is sensor `model.sensors[i]` at cycle index t.
 */
export function estimateRul(model: LinearModel, columns: number[][]): number {
  const n = columns[0].length;
  const start = Math.max(0, n - model.window);
  let sum = 0;
  for (let t = start; t < n; t++) {
    sum += predictRow(model, columns.map((col) => col[t]));
  }
  return sum / (n - start);
}
