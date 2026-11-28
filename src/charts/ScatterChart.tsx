import { useState, type KeyboardEvent } from 'react';
import { linear, niceScale, useWidth } from './chartUtils.ts';

export interface ScatterPoint {
  id: number;
  x: number; // true RUL
  y: number; // estimated RUL
}

interface Props {
  points: ScatterPoint[];
  selectedId: number;
  onSelect: (id: number) => void;
  xLabel: string;
  yLabel: string;
  diagonalLabel: string;
  capLabel: string;
  cap: number;
  ariaLabel: string;
  selectedLabel: (id: number) => string;
  pointLabel: (p: ScatterPoint) => string;
}

const M = { top: 16, right: 16, bottom: 44, left: 52 };

export function ScatterChart(props: Props) {
  const { points, selectedId, onSelect, xLabel, yLabel, diagonalLabel, capLabel, cap, ariaLabel, selectedLabel, pointLabel } = props;
  const [wrapRef, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null); // index into points
  const [focusIdx, setFocusIdx] = useState<number | null>(null);

  const height = Math.min(420, Math.max(300, width * 0.8));
  const plotW = Math.max(0, width - M.left - M.right);
  const plotH = height - M.top - M.bottom;
  const maxV = Math.max(...points.map((p) => Math.max(p.x, p.y)));
  const s = niceScale(0, maxV, width < 480 ? 4 : 6); // same scale on both axes
  const x = linear(s.lo, s.hi, M.left, M.left + plotW);
  const y = linear(s.lo, s.hi, M.top + plotH, M.top);

  const shown = hover ?? focusIdx;
  const sel = points.find((p) => p.id === selectedId);

  function onKeyDown(e: KeyboardEvent<SVGSVGElement>) {
    const cur = focusIdx ?? Math.max(0, points.findIndex((p) => p.id === selectedId));
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') setFocusIdx(Math.min(points.length - 1, cur + 1));
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') setFocusIdx(Math.max(0, cur - 1));
    else if (e.key === 'Enter' || e.key === ' ') onSelect(points[cur].id);
    else return;
    e.preventDefault();
  }

  const tip = shown !== null ? points[shown] : null;
  const tipX = tip ? x(tip.x) : 0;
  const tipFlip = tipX > width - 200;

  return (
    <div className="chart-wrap" ref={wrapRef}>
      {width > 0 && (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={ariaLabel}
          tabIndex={0}
          className="chart-svg"
          onKeyDown={onKeyDown}
          onFocus={() => setFocusIdx(Math.max(0, points.findIndex((p) => p.id === selectedId)))}
          onBlur={() => setFocusIdx(null)}
        >
          {s.ticks.map((v) => (
            <g key={v}>
              <line className="grid" x1={M.left} x2={M.left + plotW} y1={y(v)} y2={y(v)} />
              <text className="tick" x={M.left - 8} y={y(v)} dy="0.32em" textAnchor="end">{v}</text>
              <text className="tick" x={x(v)} y={M.top + plotH + 18} textAnchor="middle">{v}</text>
            </g>
          ))}
          <line className="axis" x1={M.left} x2={M.left + plotW} y1={M.top + plotH} y2={M.top + plotH} />
          <text className="axis-label" x={M.left + plotW / 2} y={height - 4} textAnchor="middle">{xLabel}</text>
          <text className="axis-label" transform={`translate(14 ${M.top + plotH / 2}) rotate(-90)`} textAnchor="middle">
            {yLabel}
          </text>

          {/* Reference lines: perfect estimate (y = x) and the model's cap. */}
          <line className="ref-line" x1={x(s.lo)} y1={y(s.lo)} x2={x(s.hi)} y2={y(s.hi)} />
          <text className="ref-label" x={x(s.hi) - 4} y={y(s.hi) + 14} textAnchor="end">{diagonalLabel}</text>
          <line className="ref-line" x1={M.left} x2={M.left + plotW} y1={y(cap)} y2={y(cap)} />
          <text className="ref-label" x={M.left + 6} y={y(cap) - 6}>{capLabel}</text>

          {points.map((p, i) => (
            <g key={p.id}>
              <circle className="dot dot-point" cx={x(p.x)} cy={y(p.y)} r={4} />
              <circle
                cx={x(p.x)}
                cy={y(p.y)}
                r={12}
                fill="transparent"
                className="hit"
                onPointerEnter={() => setHover(i)}
                onPointerLeave={() => setHover(null)}
                onClick={() => onSelect(p.id)}
              />
            </g>
          ))}
          {tip && tip.id !== selectedId && <circle className="dot dot-hover" cx={x(tip.x)} cy={y(tip.y)} r={6} pointerEvents="none" />}
          {sel && (
            <g pointerEvents="none">
              <circle className="dot dot-selected" cx={x(sel.x)} cy={y(sel.y)} r={6} />
              <text
                className="point-label"
                x={x(sel.x) + (x(sel.x) > width - 90 ? -10 : 10)}
                y={y(sel.y) - 10}
                textAnchor={x(sel.x) > width - 90 ? 'end' : 'start'}
              >
                {selectedLabel(sel.id)}
              </text>
            </g>
          )}
        </svg>
      )}
      {tip && (
        <div
          className="tooltip"
          style={{ left: tipFlip ? undefined : tipX + 14, right: tipFlip ? width - tipX + 14 : undefined, top: Math.max(0, y(tip.y) - 20) }}
          aria-live="polite"
        >
          {pointLabel(tip)}
        </div>
      )}
    </div>
  );
}
