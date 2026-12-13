import { scaleLinear } from 'd3-scale';
import { DATA_COLORS } from '../../core/colors.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import styles from './ResamplingViz.module.css';

const BINS = 30;
const CURVE_POINTS = 120;
const BRACKET_ROW = 16;

export interface Marker {
  value: number;
  color: string;
  label: string;
  dashed?: boolean;
}

export interface IntervalMark {
  lower: number;
  upper: number;
  color: string;
  label: string;
}

interface ReplicateHistogramProps {
  /** Replicates drawn so far. */
  values: readonly number[];
  /** Fixed horizontal range, so the axis does not jump while replicates accumulate. */
  domain: [number, number];
  /** Values counted in this color stand out (for example permutations at least as extreme). */
  highlight?: (value: number) => boolean;
  color?: string;
  markers?: readonly Marker[];
  intervals?: readonly IntervalMark[];
  /** Outline histogram of a second set of values, drawn on the same density scale. */
  comparison?: { values: readonly number[]; color: string };
  /** Reference density curve. */
  density?: { f: (x: number) => number; color: string };
  xLabel: string;
  label: string;
  note: string;
  aspect?: number;
}

function binCounts(values: readonly number[], lo: number, width: number): number[] {
  const counts = new Array<number>(BINS).fill(0);
  for (const v of values) {
    const k = Math.floor((v - lo) / width);
    if (k >= 0 && k < BINS) counts[k] = (counts[k] ?? 0) + 1;
    else if (k === BINS) counts[BINS - 1] = (counts[BINS - 1] ?? 0) + 1;
  }
  return counts;
}

/**
 * Histogram of replicates on a density scale (bar area adds up to 1), with
 * vertical markers for estimates and brackets for intervals underneath.
 */
export function ReplicateHistogram({
  values,
  domain,
  highlight,
  color = DATA_COLORS.primary,
  markers = [],
  intervals = [],
  comparison,
  density,
  xLabel,
  label,
  note,
  aspect = 0.5,
}: ReplicateHistogramProps) {
  const [lo, hi] = domain;
  const width = (hi - lo) / BINS || 1;
  const counts = binCounts(values, lo, width);
  const highlighted = highlight ? binCounts(values.filter(highlight), lo, width) : null;
  const total = Math.max(1, values.length);
  const heights = counts.map((c) => c / (total * width));
  const compareHeights = comparison
    ? binCounts(comparison.values, lo, width).map(
        (c) => c / (Math.max(1, comparison.values.length) * width),
      )
    : [];
  const grid = Array.from(
    { length: CURVE_POINTS + 1 },
    (_, i) => lo + ((hi - lo) * i) / CURVE_POINTS,
  );
  const curve = density ? grid.map((x) => density.f(x)) : [];
  const yMax =
    Math.max(1e-9, ...heights, ...compareHeights, ...curve.filter(Number.isFinite)) * 1.1;
  const extra = intervals.length * BRACKET_ROW;

  return (
    <div>
      <ChartSvg
        label={label}
        aspect={aspect}
        minHeight={200 + extra}
        maxHeight={320 + extra}
        margins={{ top: 22, right: 16, bottom: 46 + extra, left: intervals.length ? 92 : 60 }}
      >
        {(box) => {
          const bottom = box.inner.top + box.inner.height;
          const x = scaleLinear()
            .domain([lo, hi])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const y = scaleLinear().domain([0, yMax]).range([bottom, box.inner.top]).clamp(true);
          const bw = x(lo + width) - x(lo);
          return (
            <g>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={4}
                label="Densidad"
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={bottom}
                ticks={Math.max(3, Math.round(box.inner.width / 70))}
                label={xLabel}
              />
              <g aria-hidden="true">
                {heights.map((h, k) => (
                  <rect
                    key={k}
                    x={x(lo + k * width) + 0.5}
                    width={Math.max(0, bw - 1)}
                    y={y(h)}
                    height={bottom - y(h)}
                    fill={color}
                    opacity={0.55}
                  />
                ))}
                {highlighted?.map((c, k) => {
                  const h = c / (total * width);
                  return c ? (
                    <rect
                      key={`h${k}`}
                      x={x(lo + k * width) + 0.5}
                      width={Math.max(0, bw - 1)}
                      y={y(h)}
                      height={bottom - y(h)}
                      fill={DATA_COLORS.negative}
                      opacity={0.85}
                    />
                  ) : null;
                })}
                {comparison && (
                  <polyline
                    points={compareHeights
                      .flatMap((h, k) => [
                        `${x(lo + k * width)},${y(h)}`,
                        `${x(lo + (k + 1) * width)},${y(h)}`,
                      ])
                      .join(' ')}
                    fill="none"
                    stroke={comparison.color}
                    strokeWidth={2}
                  />
                )}
                {density && (
                  <polyline
                    points={grid.map((v, i) => `${x(v)},${y(curve[i] as number)}`).join(' ')}
                    fill="none"
                    stroke={density.color}
                    strokeWidth={2.5}
                  />
                )}
                {markers.map((m, k) => (
                  <g key={`m${k}`}>
                    <line
                      x1={x(m.value)}
                      x2={x(m.value)}
                      y1={box.inner.top - 4}
                      y2={bottom}
                      stroke={m.color}
                      strokeWidth={m.dashed ? 2 : 3}
                      strokeDasharray={m.dashed ? '6 4' : undefined}
                    />
                    <text
                      x={x(m.value)}
                      y={box.inner.top - 8}
                      textAnchor={k % 2 ? 'start' : 'end'}
                      dx={k % 2 ? 4 : -4}
                      className={styles.chartLabel}
                    >
                      {m.label}
                    </text>
                  </g>
                ))}
                {intervals.map((iv, k) => {
                  const yy = bottom + 40 + (k + 0.6) * BRACKET_ROW;
                  return (
                    <g key={`i${k}`}>
                      <line
                        x1={x(iv.lower)}
                        x2={x(iv.upper)}
                        y1={yy}
                        y2={yy}
                        stroke={iv.color}
                        strokeWidth={3}
                      />
                      <line
                        x1={x(iv.lower)}
                        x2={x(iv.lower)}
                        y1={yy - 5}
                        y2={yy + 5}
                        stroke={iv.color}
                        strokeWidth={2}
                      />
                      <line
                        x1={x(iv.upper)}
                        x2={x(iv.upper)}
                        y1={yy - 5}
                        y2={yy + 5}
                        stroke={iv.color}
                        strokeWidth={2}
                      />
                      <text
                        x={box.inner.left - 6}
                        y={yy}
                        dy="0.35em"
                        textAnchor="end"
                        className={styles.chartLabel}
                      >
                        {iv.label}
                      </text>
                    </g>
                  );
                })}
              </g>
            </g>
          );
        }}
      </ChartSvg>
      <p className={styles.note}>{note}</p>
    </div>
  );
}
