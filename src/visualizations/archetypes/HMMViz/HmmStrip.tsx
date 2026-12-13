import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import svgStyles from '../../core/svg/svg.module.css';

export interface StripRow {
  label: string;
  /**
   * state: each value is a hidden state index, drawn as a colored cell (null
   * is an unknown state). symbol: each cell shows texts[t] on a light cell
   * colored by the value, if any. probability: each value in [0, 1] is the
   * probability of the second state, drawn as a stacked column (null is not
   * computed yet).
   */
  kind: 'state' | 'symbol' | 'probability';
  values: readonly (number | null)[];
  texts?: readonly string[];
}

interface HmmStripProps {
  rows: readonly StripRow[];
  /** Number of time steps of the whole sequence. */
  length: number;
  /** Columns drawn so far; later columns are empty. */
  shown: number;
  /** Column outlined as the current time, or null. */
  current?: number | null;
  label: string;
}

const ROW_HEIGHT = 22;
const ROW_GAP = 6;
const LABEL_WIDTH = 104;
/** Cells narrower than this omit their text. */
const MIN_TEXT_CELL = 9;
const LIGHT_MIX = 30;

/** Time strip of a hidden Markov model: hidden states, observations and estimates aligned by time. */
export function HmmStrip({ rows, length, shown, current = null, label }: HmmStripProps) {
  const height = rows.length * (ROW_HEIGHT + ROW_GAP) + 22;
  return (
    <ChartSvg
      label={label}
      aspect={height / 640}
      minHeight={height}
      maxHeight={height}
      margins={{ top: 4, right: 8, bottom: 18, left: LABEL_WIDTH }}
    >
      {(box) => {
        const cell = box.inner.width / Math.max(1, length);
        const x = (t: number) => box.inner.left + t * cell;
        const tickStep = Math.max(1, Math.ceil(length / 10 / 5) * 5);
        return (
          <>
            {rows.map((row, r) => {
              const y = box.inner.top + r * (ROW_HEIGHT + ROW_GAP);
              return (
                <g key={row.label}>
                  <text
                    className={svgStyles.tickLabel}
                    x={box.inner.left - 6}
                    y={y + ROW_HEIGHT / 2}
                    textAnchor="end"
                    dominantBaseline="middle"
                  >
                    {row.label}
                  </text>
                  {Array.from({ length }, (_, t) => {
                    const visible = t < shown;
                    const value = row.values[t] ?? null;
                    const left = x(t) + 0.5;
                    const width = Math.max(0.5, cell - 1);
                    if (!visible) {
                      return (
                        <rect
                          key={t}
                          x={left}
                          y={y}
                          width={width}
                          height={ROW_HEIGHT}
                          fill="none"
                          stroke={DATA_COLORS.grid}
                        />
                      );
                    }
                    if (row.kind === 'probability' && value === null) {
                      return (
                        <rect
                          key={t}
                          x={left}
                          y={y}
                          width={width}
                          height={ROW_HEIGHT}
                          fill="none"
                          stroke={DATA_COLORS.grid}
                        />
                      );
                    }
                    if (row.kind === 'probability') {
                      const p = Math.min(1, Math.max(0, value ?? 0));
                      return (
                        <g key={t}>
                          <rect
                            x={left}
                            y={y}
                            width={width}
                            height={ROW_HEIGHT}
                            fill={`color-mix(in srgb, ${seriesColor(0)} ${LIGHT_MIX}%, transparent)`}
                          />
                          <rect
                            x={left}
                            y={y + ROW_HEIGHT * (1 - p)}
                            width={width}
                            height={ROW_HEIGHT * p}
                            fill={seriesColor(1)}
                          />
                        </g>
                      );
                    }
                    const fill =
                      value === null
                        ? 'none'
                        : row.kind === 'state'
                          ? seriesColor(value)
                          : `color-mix(in srgb, ${seriesColor(value)} ${LIGHT_MIX}%, transparent)`;
                    return (
                      <g key={t}>
                        <rect
                          x={left}
                          y={y}
                          width={width}
                          height={ROW_HEIGHT}
                          fill={fill}
                          stroke={
                            value !== null
                              ? 'none'
                              : row.kind === 'state'
                                ? DATA_COLORS.muted
                                : DATA_COLORS.grid
                          }
                          strokeDasharray={
                            value === null && row.kind === 'state' ? '2 2' : undefined
                          }
                        />
                        {row.texts && cell >= MIN_TEXT_CELL && (
                          <text
                            className={svgStyles.tickLabel}
                            x={left + width / 2}
                            y={y + ROW_HEIGHT / 2}
                            textAnchor="middle"
                            dominantBaseline="middle"
                          >
                            {row.texts[t]}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </g>
              );
            })}
            {current !== null && current >= 0 && current < length && (
              <rect
                x={x(current)}
                y={box.inner.top - 2}
                width={cell}
                height={rows.length * (ROW_HEIGHT + ROW_GAP) - ROW_GAP + 4}
                fill="none"
                stroke={DATA_COLORS.highlight}
                strokeWidth={2}
              />
            )}
            {Array.from({ length: Math.floor(length / tickStep) + 1 }, (_, k) => k * tickStep)
              .filter((t) => t >= 1 && t <= length)
              .map((t) => (
                <text
                  key={t}
                  className={svgStyles.tickLabel}
                  x={x(t - 1) + cell / 2}
                  y={box.height - 4}
                  textAnchor="middle"
                >
                  {t}
                </text>
              ))}
          </>
        );
      }}
    </ChartSvg>
  );
}
