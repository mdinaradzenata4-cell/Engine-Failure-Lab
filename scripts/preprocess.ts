// One-off preprocessing: reads data/raw (NASA C-MAPSS FD001), fits the
// baseline linear model, evaluates it, and writes small JSON files to
// shared/data/. Run with:  npm run preprocess   (Node 22.18+ / 24)

import fs from 'node:fs';
import path from 'node:path';
import { estimateRul, type LinearModel } from '../shared/model.ts';
import { planInspection } from '../shared/planner.ts';

// ---- Fixed choices (decided before looking at any test error) -------------
const RUL_CAP = 125; // training target = min(RUL, 125)
const WINDOW = 5; // average estimates over the last 5 cycles
const VALIDATION_EVERY = 5; // engines with id % 5 === 0 -> validation (20%)
const VALIDATION_CUT_RULS = [10, 25, 50, 75, 100, 125, 150];
const MIN_OBSERVED_CYCLES = 31; // shortest test engine has 31 cycles

const ROOT = path.resolve(import.meta.dirname, '..');
const RAW = path.join(ROOT, 'data', 'raw');
const OUT = path.join(ROOT, 'shared', 'data');

// ---- Load -----------------------------------------------------------------
type Row = number[]; // [unit, cycle, set1, set2, set3, s1..s21]
const SENSOR_COL0 = 5;

function loadRows(file: string): Row[] {
  const lines = fs.readFileSync(path.join(RAW, file), 'utf8').trim().split(/\r?\n/);
  return lines.map((line, i) => {
    const row = line.trim().split(/\s+/).map(Number);
    if (row.length !== 26 || row.some(Number.isNaN)) throw new Error(`${file} line ${i + 1}: bad row`);
    return row;
  });
}

/** Group rows by engine, checking cycles are 1..n in order. */
function byEngine(rows: Row[], file: string): Map<number, Row[]> {
  const m = new Map<number, Row[]>();
  for (const r of rows) {
    const list = m.get(r[0]) ?? [];
    if (r[1] !== list.length + 1) throw new Error(`${file}: engine ${r[0]} cycle ${r[1]} out of order`);
    list.push(r);
    m.set(r[0], list);
  }
  return m;
}

const train = byEngine(loadRows('train_FD001.txt'), 'train');
const test = byEngine(loadRows('test_FD001.txt'), 'test');
const trueRul = fs.readFileSync(path.join(RAW, 'RUL_FD001.txt'), 'utf8').trim().split(/\s+/).map(Number);
if (train.size !== 100 || test.size !== 100 || trueRul.length !== 100) throw new Error('expected 100/100/100');

// ---- Feature selection: drop sensors with < 3 distinct training values ----
const allTrainRows = [...train.values()].flat();
const sensorCols: number[] = [];
const dropped: number[] = [];
for (let c = SENSOR_COL0; c < 26; c++) {
  const distinct = new Set(allTrainRows.map((r) => r[c])).size;
  (distinct >= 3 ? sensorCols : dropped).push(c);
}
const sensorIds = sensorCols.map((c) => `s${c - SENSOR_COL0 + 1}`);
console.log(`Informative sensors (${sensorIds.length}): ${sensorIds.join(', ')}`);
console.log(`Dropped (constant / 2 values): ${dropped.map((c) => `s${c - SENSOR_COL0 + 1}`).join(', ')}`);

// ---- Linear regression (normal equations, plain TS) -----------------------
function solve(A: number[][], b: number[]): number[] {
  // Gaussian elimination with partial pivoting.
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let k = 0; k < n; k++) {
    let p = k;
    for (let i = k + 1; i < n; i++) if (Math.abs(M[i][k]) > Math.abs(M[p][k])) p = i;
    [M[k], M[p]] = [M[p], M[k]];
    if (Math.abs(M[k][k]) < 1e-12) throw new Error('singular matrix');
    for (let i = k + 1; i < n; i++) {
      const f = M[i][k] / M[k][k];
      for (let j = k; j <= n; j++) M[i][j] -= f * M[k][j];
    }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = M[i][n];
    for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j];
    x[i] = s / M[i][i];
  }
  return x;
}

function fit(engines: Row[][], cap: number): LinearModel {
  const rows = engines.flat();
  const X = rows.map((r) => sensorCols.map((c) => r[c]));
  const y = engines.flatMap((e) => e.map((r) => Math.min(cap, e.length - r[1])));
  const p = sensorCols.length;
  const mean = sensorCols.map((_, j) => X.reduce((s, x) => s + x[j], 0) / X.length);
  const std = sensorCols.map((_, j) => Math.sqrt(X.reduce((s, x) => s + (x[j] - mean[j]) ** 2, 0) / X.length));
  // Design matrix with intercept column first.
  const Z = X.map((x) => [1, ...x.map((v, j) => (v - mean[j]) / std[j])]);
  const XtX = Array.from({ length: p + 1 }, () => new Array(p + 1).fill(0));
  const Xty = new Array(p + 1).fill(0);
  for (let i = 0; i < Z.length; i++) {
    for (let a = 0; a <= p; a++) {
      Xty[a] += Z[i][a] * y[i];
      for (let b = 0; b <= p; b++) XtX[a][b] += Z[i][a] * Z[i][b];
    }
  }
  const beta = solve(XtX, Xty);
  return { sensors: sensorIds, mean, std, intercept: beta[0], weights: beta.slice(1), cap, window: WINDOW };
}

const columnsOf = (rows: Row[]) => sensorCols.map((c) => rows.map((r) => r[c]));

function metrics(pairs: { est: number; truth: number }[]) {
  const errs = pairs.map((p) => p.est - p.truth);
  const mae = errs.reduce((s, e) => s + Math.abs(e), 0) / errs.length;
  const rmse = Math.sqrt(errs.reduce((s, e) => s + e * e, 0) / errs.length);
  return { mae, rmse, n: errs.length };
}

// ---- Validation on held-out TRAINING engines (extra information only) -----
const trainIds = [...train.keys()];
const valIds = trainIds.filter((id) => id % VALIDATION_EVERY === 0);
const fitIds = trainIds.filter((id) => id % VALIDATION_EVERY !== 0);
const variants = [
  { key: 'cap125_avg5', cap: RUL_CAP, window: WINDOW, chosen: true },
  { key: 'cap125_last1', cap: RUL_CAP, window: 1, chosen: false },
  { key: 'nocap_avg5', cap: Infinity, window: WINDOW, chosen: false },
  { key: 'nocap_last1', cap: Infinity, window: 1, chosen: false },
];
type Case = { est: number; truth: number; lastCycle: number };
let chosenValCases: Case[] = [];
const validation = variants.map((v) => {
  const m = { ...fit(fitIds.map((id) => train.get(id)!), v.cap), window: v.window };
  const cases: Case[] = [];
  for (const id of valIds) {
    const rows = train.get(id)!;
    for (const rul of VALIDATION_CUT_RULS) {
      const observed = rows.length - rul;
      if (observed < MIN_OBSERVED_CYCLES) continue;
      cases.push({ est: estimateRul(m, columnsOf(rows.slice(0, observed))), truth: rul, lastCycle: observed });
    }
  }
  if (v.chosen) chosenValCases = cases;
  return { variant: v.key, chosen: v.chosen, ...metrics(cases) };
});
console.log(`\nValidation (fit on ${fitIds.length} training engines, scored on ${valIds.length} held-out training engines, true RUL uncapped):`);
for (const v of validation) {
  console.log(`  ${v.variant.padEnd(13)} MAE ${v.mae.toFixed(2).padStart(6)}  RMSE ${v.rmse.toFixed(2).padStart(6)}  (n=${v.n})${v.chosen ? '  <- fixed choice' : ''}`);
}

// ---- Safety margin: chosen on VALIDATION only ------------------------------
// Margin = validation RMSE x multiplier. Pick the smallest multiplier for which
// the suggested inspection cycle is strictly before the true failure cycle in
// at least 95% of validation cases. If none qualifies, use the largest.
// (The margin was revisited after a first test run used the test RMSE; the
// final value below is selected on validation data only.)
const MULTIPLIERS = [1, 1.5, 2, 2.5, 3];
const ON_TIME_TARGET = 0.95;
const roundEst = (x: number) => Math.round(x * 10) / 10; // same rounding the app shows
const isOnTime = (c: Case, margin: number) =>
  planInspection(roundEst(c.est), margin, c.lastCycle).inspectByCycle < c.lastCycle + c.truth;
const validationRmse = validation.find((v) => v.chosen)!.rmse;
const candidates = MULTIPLIERS.map((multiplier) => {
  const margin = multiplier * validationRmse;
  const onTime = chosenValCases.filter((c) => isOnTime(c, margin)).length;
  return { multiplier, margin, onTimeShare: onTime / chosenValCases.length };
});
const picked = candidates.find((c) => c.onTimeShare >= ON_TIME_TARGET);
const criterionMet = picked !== undefined;
const chosenMargin = picked ?? candidates[candidates.length - 1];
console.log(`\nSafety margin on validation (validation RMSE ${validationRmse.toFixed(2)}, target on-time >= ${ON_TIME_TARGET * 100}%):`);
for (const c of candidates) {
  console.log(`  x${c.multiplier.toFixed(1)}  margin ${c.margin.toFixed(1).padStart(5)}  on-time ${(c.onTimeShare * 100).toFixed(1)}%${c === chosenMargin ? '  <- chosen' : ''}`);
}
if (!criterionMet) console.log('  No multiplier met the criterion; using the largest.');

// ---- Final model: fixed choice, refit on all 100 training engines ---------
const model = fit([...train.values()], RUL_CAP);

// ---- Test evaluation: run ONCE ---------------------------------------------
const perEngine = [...test.entries()].map(([id, rows]) => {
  const est = estimateRul(model, columnsOf(rows));
  return { id, lastCycle: rows.length, est, estimatedRul: roundEst(est), trueRul: trueRul[id - 1] };
});
const testMetrics = metrics(perEngine.map((e) => ({ est: e.est, truth: e.trueRul })));
const split = { urgent: 0, soon: 0, routine: 0 };
let lateCount = 0;
for (const e of perEngine) {
  const plan = planInspection(e.estimatedRul, chosenMargin.margin, e.lastCycle);
  split[plan.urgency]++;
  if (plan.inspectByCycle >= e.lastCycle + e.trueRul) lateCount++;
}
console.log(`\nTEST (100 engines, true RUL from RUL_FD001.txt): MAE ${testMetrics.mae.toFixed(2)}  RMSE ${testMetrics.rmse.toFixed(2)}`);
console.log(`Urgency split (margin ${chosenMargin.margin.toFixed(1)}): urgent ${split.urgent}, soon ${split.soon}, routine ${split.routine}`);
console.log(`Suggested inspection cycle at or after the true failure cycle: ${lateCount} of ${perEngine.length}`);

// ---- Write JSON ------------------------------------------------------------
const round = (x: number, d = 6) => Number(x.toPrecision(d + 3));
fs.mkdirSync(OUT, { recursive: true });
const modelJson = {
  generatedBy: 'scripts/preprocess.ts',
  dataset: 'FD001',
  facts: {
    trainEngines: train.size,
    trainRows: allTrainRows.length,
    testEngines: test.size,
    testRows: [...test.values()].reduce((s, r) => s + r.length, 0),
    droppedSensors: dropped.map((c) => `s${c - SENSOR_COL0 + 1}`),
  },
  model: {
    ...model,
    mean: model.mean.map((x) => round(x)),
    std: model.std.map((x) => round(x)),
    weights: model.weights.map((x) => round(x)),
    intercept: round(model.intercept),
  },
  test: { mae: round(testMetrics.mae, 2), rmse: round(testMetrics.rmse, 2), n: testMetrics.n },
  margin: {
    value: round(chosenMargin.margin, 2),
    multiplier: chosenMargin.multiplier,
    validationRmse: round(validationRmse, 2),
    onTimeTarget: ON_TIME_TARGET,
    criterionMet,
    candidates: candidates.map((c) => ({ ...c, margin: round(c.margin, 2), onTimeShare: round(c.onTimeShare, 3) })),
    validationCases: chosenValCases.length,
    revisitedAfterFirstTestRun: true,
  },
  testPlan: { urgencySplit: split, lateCount, n: perEngine.length },
  validation: {
    note: 'Extra information. Fit on 80 training engines, scored on 20 held-out training engines (id % 5 === 0) cut at true RUL ' + VALIDATION_CUT_RULS.join('/') + '.',
    variants: validation.map((v) => ({ ...v, mae: round(v.mae, 2), rmse: round(v.rmse, 2) })),
  },
  engines: perEngine.map(({ est: _unrounded, ...e }) => e),
};
const enginesJson = {
  sensors: sensorIds,
  // engines[k].values[i][t] = sensor i of engine k at cycle t+1 (raw values as in the source file)
  engines: [...test.entries()].map(([id, rows]) => ({ id, values: columnsOf(rows) })),
};
for (const [name, obj] of [['model.json', modelJson], ['test-engines.json', enginesJson]] as const) {
  const file = path.join(OUT, name);
  fs.writeFileSync(file, JSON.stringify(obj));
  console.log(`Wrote shared/data/${name} (${(fs.statSync(file).size / 1024).toFixed(0)} KB)`);
}
