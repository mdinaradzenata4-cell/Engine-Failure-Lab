import { useState } from 'react';
import { useLang } from '../i18n/LanguageProvider.tsx';
import { ALL_RESULTS, modelData } from '../data.ts';
import type { DictKey } from '../i18n/en.ts';
import { ScatterChart } from '../charts/ScatterChart.tsx';
import { UrgencyBadge } from './UrgencyBadge.tsx';
import type { Urgency } from '../../shared/planner.ts';

const POINTS = ALL_RESULTS.map((r) => ({ id: r.id, x: r.trueRul, y: r.estimatedRul }));

export function Accuracy({ engineId, onSelect }: { engineId: number; onSelect: (id: number) => void }) {
  const { t, num } = useLang();
  const [showTable, setShowTable] = useState(false);
  const { test, testPlan, margin, model, validation } = modelData;
  const pct = (share: number) => `${num(share * 100, 1)}%`;
  const signed = (x: number) => (x > 0 ? '+' : '') + num(x, 1);

  function selectAndScroll(id: number) {
    onSelect(id);
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('engine')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }

  return (
    <section className="section section-alt" id="accuracy" aria-labelledby="accuracy-title">
      <div className="container">
        <h2 id="accuracy-title">{t('accuracy.title')}</h2>
        <p className="section-lead">{t('accuracy.lead', { n: test.n })}</p>

        <div className="tiles tiles-3">
          <div className="tile">
            <div className="tile-label">{t('accuracy.mae')}</div>
            <div className="tile-value tile-value-lg">{t('common.cycles', { n: num(test.mae, 1) })}</div>
            <div className="tile-note">{t('accuracy.maeNote')}</div>
          </div>
          <div className="tile">
            <div className="tile-label">{t('accuracy.rmse')}</div>
            <div className="tile-value tile-value-lg">{t('common.cycles', { n: num(test.rmse, 1) })}</div>
            <div className="tile-note">{t('accuracy.rmseNote')}</div>
          </div>
          <div className="tile">
            <div className="tile-label">{t('accuracy.late')}</div>
            <div className="tile-value tile-value-lg">
              {t('accuracy.lateValue', { late: testPlan.lateCount, n: testPlan.n })}
            </div>
            <div className="tile-note">{t('accuracy.lateNote', { margin: num(margin.value, 1) })}</div>
          </div>
        </div>

        <div className="split">
          <span className="split-label">{t('accuracy.split', { n: testPlan.n })}:</span>
          {(['urgent', 'soon', 'routine'] as Urgency[]).map((u) => (
            <span key={u} className="split-item">
              <UrgencyBadge urgency={u} /> <strong>{testPlan.urgencySplit[u]}</strong>
            </span>
          ))}
        </div>

        <div className="card chart-card">
          <h3>{t('accuracy.chartTitle')}</h3>
          <p className="chart-hint">{t('accuracy.chartNote')}</p>
          <ScatterChart
            points={POINTS}
            selectedId={engineId}
            onSelect={selectAndScroll}
            xLabel={t('accuracy.xAxis')}
            yLabel={t('accuracy.yAxis')}
            diagonalLabel={t('accuracy.diagonal')}
            capLabel={t('accuracy.cap', { cap: model.cap })}
            cap={model.cap}
            ariaLabel={t('accuracy.summary', { n: test.n, mae: num(test.mae, 1), rmse: num(test.rmse, 1) })}
            selectedLabel={(id) => t('results.title', { id })}
            pointLabel={(p) => t('accuracy.pointLabel', { id: p.id, est: num(p.y, 1), truth: p.x })}
          />
          <p className="chart-hint">{t('accuracy.keyboardHint')}</p>
          <details className="table-view" onToggle={(e) => setShowTable(e.currentTarget.open)}>
            <summary>{t('accuracy.tableShow')}</summary>
            {showTable && (
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">{t('accuracy.colEngine')}</th>
                      <th scope="col">{t('accuracy.colLast')}</th>
                      <th scope="col">{t('accuracy.colEst')}</th>
                      <th scope="col">{t('accuracy.colTrue')}</th>
                      <th scope="col">{t('accuracy.colError')}</th>
                      <th scope="col">{t('accuracy.colUrgency')}</th>
                      <th scope="col">{t('accuracy.colInspect')}</th>
                      <th scope="col">{t('accuracy.colBefore')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ALL_RESULTS.map((r) => (
                      <tr key={r.id} aria-current={r.id === engineId ? 'true' : undefined}>
                        <td>
                          <button type="button" className="link-btn" onClick={() => selectAndScroll(r.id)}>
                            {r.id}
                          </button>
                        </td>
                        <td>{r.lastCycle}</td>
                        <td>{num(r.estimatedRul, 1)}</td>
                        <td>{r.trueRul}</td>
                        <td>{signed(r.error)}</td>
                        <td>{t(`urgency.${r.plan.urgency}`)}</td>
                        <td>{r.plan.inspectByCycle}</td>
                        <td>{r.inspectionBeforeFailure ? t('common.yes') : t('common.no')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </details>
        </div>

        <details className="card extra">
          <summary>{t('accuracy.validationTitle')}</summary>
          <p className="chart-hint">
            {t('accuracy.validationNote', { cases: margin.validationCases, cap: model.cap, window: model.window })}
          </p>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th scope="col">{t('accuracy.colVariant')}</th>
                  <th scope="col">MAE</th>
                  <th scope="col">RMSE</th>
                </tr>
              </thead>
              <tbody>
                {validation.variants.map((v) => (
                  <tr key={v.variant}>
                    <td>{t(`variant.${v.variant}` as DictKey)}</td>
                    <td>{num(v.mae, 2)}</td>
                    <td>{num(v.rmse, 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th scope="col">{t('accuracy.colMultiplier')}</th>
                  <th scope="col">{t('accuracy.colMargin')}</th>
                  <th scope="col">{t('accuracy.colOnTime')}</th>
                </tr>
              </thead>
              <tbody>
                {margin.candidates.map((c) => (
                  <tr key={c.multiplier} aria-current={c.multiplier === margin.multiplier ? 'true' : undefined}>
                    <td>
                      ×{num(c.multiplier, 1)}
                      {c.multiplier === margin.multiplier ? ` (${t('common.chosen')})` : ''}
                    </td>
                    <td>{num(c.margin, 1)}</td>
                    <td>{pct(c.onTimeShare)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </div>
    </section>
  );
}
