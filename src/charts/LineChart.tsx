import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { linear, niceScale, useWidth } from './chartUtils.ts';

interface Props {
  xs: number[]; // e.g. cycles 1..n
  raw: number[];
  smooth: number[];
  rawLabel: string;
  smoothLabel: string;
  xLabel: string;
  unit: string;
  ariaLabel: string;
  formatY: (v: number, decimals: number) => string;
  formatXTooltip: (x: number) => string;
}

const HEIGHT = 280;
const M = { top: 28, right: 16, bottom: 40, left: 64 };

export function LineChart({ xs, raw, smooth, rawLabel, smoothLabel, xLabel, unit, ariaLabel, formatY, formatXTooltip }: Props) {
  const [wrapRef, width] = useWidth<HTMLDivElement>();
  const [activeRaw, setActive] = useState<number | null>(null);
  // The series can change (other engine/sensor) while a position is active;
  // never index past the end of the current data.
  const active = activeRaw !== null && activeRaw < xs.length ? activeRaw : null;

  const plotW = Math.max(0, width - M.left - M.right);
  const plotH = HEIGHT - M.top - M.bottom;
  // X runs from 0 to the last cycle exactly; ticks are "nice" values inside it.
  const xMax = xs[xs.length - 1];
  const xTicks = niceScale(0, xMax, width < 480 ? 4 : 8).ticks.filter((v) => v <= xMax);
  const allY = raw.concat(smooth);
  const yScale = niceScale(Math.min(...allY), Math.max(...allY), 5);
  const x = linear(0, xMax, M.left, M.left + plotW);
  const y = linear(yScale.lo, yScale.hi, M.top + plotH, M.top);
  const path = (vals: number[]) => vals.map((v, i) => `${i ? 'L' : 'M'}${x(xs[i]).toFixed(1)},${y(v).toFixed(1)}`).join('');

  function onPointerMove(e: PointerEvent<SVGRectElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const xv = ((e.clientX - box.left) / box.width) * xMax;
    let best = 0;
    for (let i = 1; i < xs.length; i++) if (Math.abs(xs[i] - xv) < Math.abs(xs[best] - xv)) best = i;
    setActive(best);
  }
  function onKeyDown(e: KeyboardEvent<SVGSVGElement>) {
    const last = xs.length - 1;
    const cur = active ?? last;
    const next =
      e.key === 'ArrowLeft' ? Math.max(0, cur - 1)
      : e.key === 'ArrowRight' ? Math.min(last, cur + 1)
      : e.key === 'Home' ? 0
      : e.key === 'End' ? last
      : null;
    if (next !== null) {
      e.preventDefault();
      setActive(next);
    }
  }

  const tipLeft = active !== null ? x(xs[active]) : 0;
  const tipFlip = tipLeft > width - 190;

  return (
    <div className="chart">
      <ul className="legend" aria-hidden="true">
        <li><span className="key key-line key-raw" />{rawLabel}</li>
        <li><span className="key key-line key-smooth" />{smoothLabel}</li>
      </ul>
      <div className="chart-wrap" ref={wrapRef}>
        {width > 0 && (
          <svg
            width={width}
            height={HEIGHT}
            role="img"
            aria-label={ariaLabel}
            tabIndex={0}
            onKeyDown={onKeyDown}
            onFocus={() => setActive((a) => a ?? xs.length - 1)}
            onBlur={() => setActive(null)}
            className="chart-svg"
          >
            {yScale.ticks.map((v) => (
              <g key={v}>
                <line className="grid" x1={M.left} x2={M.left + plotW} y1={y(v)} y2={y(v)} />
                <text className="tick" x={M.left - 8} y={y(v)} dy="0.32em" textAnchor="end">
                  {formatY(v, yScale.decimals)}
                </text>
              </g>
            ))}
            {xTicks.map((v) => (
              <text key={v} className="tick" x={x(v)} y={M.top + plotH + 18} textAnchor="middle">
                {v}
              </text>
            ))}
            <line className="axis" x1={M.left} x2={M.left + plotW} y1={M.top + plotH} y2={M.top + plotH} />
            <text className="axis-label" x={M.left + plotW / 2} y={HEIGHT - 4} textAnchor="middle">
              {xLabel}
            </text>
            {unit && (
              <text className="axis-label" x={M.left - 8} y={M.top - 14} textAnchor="end">
                {unit}
              </text>
            )}
            <path className="line-raw" d={path(raw)} />
            <path className="line-smooth" d={path(smooth)} />
            {active !== null && (
              <g>
                <line className="crosshair" x1={x(xs[active])} x2={x(xs[active])} y1={M.top} y2={M.top + plotH} />
                <circle className="dot dot-raw" cx={x(xs[active])} cy={y(raw[active])} r={4} />
                <circle className="dot dot-smooth" cx={x(xs[active])} cy={y(smooth[active])} r={4} />
              </g>
            )}
            <rect
              x={M.left}
              y={M.top}
              width={plotW}
              height={plotH}
              fill="transparent"
              onPointerMove={onPointerMove}
              onPointerLeave={() => setActive(null)}
            />
          </svg>
        )}
        {active !== null && (
          <div
            className="tooltip"
            style={{ left: tipFlip ? undefined : tipLeft + 12, right: tipFlip ? width - tipLeft + 12 : undefined, top: M.top }}
            aria-live="polite"
          >
            <div className="tooltip-title">{formatXTooltip(xs[active])}</div>
            <div className="tooltip-row">
              <span className="key key-line key-raw" />
              <strong>{formatY(raw[active], yScale.decimals + 1)}</strong>
              <span>{rawLabel}</span>
            </div>
            <div className="tooltip-row">
              <span className="key key-line key-smooth" />
              <strong>{formatY(smooth[active], yScale.decimals + 1)}</strong>
              <span>{smoothLabel}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
