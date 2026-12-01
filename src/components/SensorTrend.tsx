import { useId, useMemo, useState } from 'react';
import { useLang } from '../i18n/LanguageProvider.tsx';
import { modelData, useEngineData } from '../data.ts';
import { sensorInfo } from '../../shared/sensors.ts';
import type { DictKey } from '../i18n/en.ts';
import { LineChart } from '../charts/LineChart.tsx';
import { movingAverage } from '../charts/chartUtils.ts';

const SMOOTH_WINDOW = 10; // display only; the model uses its own 5-cycle average
const SENSOR_IDS = modelData.model.sensors; // the 14 informative sensors
const DEFAULT_SENSOR = 's11'; // Ps30: the sensor most correlated with RUL in training

export function SensorTrend({ engineId }: { engineId: number }) {
  const { t, num } = useLang();
  const data = useEngineData();
  const [sensorId, setSensorId] = useState(DEFAULT_SENSOR);
  const [showTable, setShowTable] = useState(false);
  const selectId = useId();

  const series = useMemo(() => {
    if (data.status !== 'ready') return null;
    const engine = data.data.engines.find((e) => e.id === engineId);
    const idx = data.data.sensors.indexOf(sensorId);
    if (!engine || idx < 0) return null;
    const raw = engine.values[idx];
    return { raw, smooth: movingAverage(raw, SMOOTH_WINDOW), xs: raw.map((_, i) => i + 1) };
  }, [data, engineId, sensorId]);

  const info = sensorInfo(sensorId)!;
  const sensorName = (id: string) => `${sensorInfo(id)!.symbol} · ${t(`sensor.${id}` as DictKey)}`;
  const withUnit = (v: string) => (info.unit ? `${v} ${info.unit}` : v);
  const fmt = (v: number, d: number) => num(v, d, true);

  return (
    <div className="trend">
      <div className="trend-head">
        <h3>{t('trend.title')}</h3>
        <div className="field">
          <label htmlFor={selectId}>{t('trend.sensorLabel')}</label>
          <select id={selectId} value={sensorId} onChange={(e) => setSensorId(e.target.value)}>
            {SENSOR_IDS.map((id) => (
              <option key={id} value={id}>
                {sensorName(id)}
                {sensorInfo(id)!.unit ? ` (${sensorInfo(id)!.unit})` : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      {data.status === 'loading' && (
        <div className="chart-skeleton" role="status">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className="sk-row" />
          ))}
          <span className="sk-line" aria-hidden="true" />
          <span className="sk-caption">{t('trend.loading')}</span>
        </div>
      )}
      {data.status === 'error' && (
        <div className="load-error" role="alert">
          <span>{t('trend.error')}</span>
          <button type="button" className="btn" onClick={data.retry}>
            {t('trend.retry')}
          </button>
        </div>
      )}
      {series && (
        <>
          <LineChart
            xs={series.xs}
            raw={series.raw}
            smooth={series.smooth}
            rawLabel={t('trend.raw')}
            smoothLabel={t('trend.smooth', { w: SMOOTH_WINDOW })}
            xLabel={t('trend.xAxis')}
            unit={info.unit}
            formatY={fmt}
            formatXTooltip={(c) => t('trend.cycleN', { n: c })}
            ariaLabel={t('trend.summary', {
              sensor: sensorName(sensorId),
              id: engineId,
              last: series.xs.length,
              first: withUnit(num(series.raw[0], 4)),
              lastValue: withUnit(num(series.raw[series.raw.length - 1], 4)),
            })}
          />
          <p className="chart-hint">{t('trend.keyboardHint')}</p>
          <p className="chart-hint">{t('trend.unitsNote')}</p>
          <details className="table-view" onToggle={(e) => setShowTable(e.currentTarget.open)}>
            <summary>{t('trend.tableShow')}</summary>
            {showTable && (
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">{t('trend.xAxis')}</th>
                      <th scope="col">
                        {t('trend.colValue')}
                        {info.unit ? ` (${info.unit})` : ''}
                      </th>
                      <th scope="col">{t('trend.colSmooth')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {series.xs.map((c, i) => (
                      <tr key={c}>
                        <td>{c}</td>
                        <td>{num(series.raw[i], 4)}</td>
                        <td>{num(series.smooth[i], 4)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </details>
        </>
      )}
    </div>
  );
}
