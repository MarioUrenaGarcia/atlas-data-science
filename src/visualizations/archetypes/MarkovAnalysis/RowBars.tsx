import { seriesColor } from '../../core/colors.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import styles from '../../core/svg/svg.module.css';
import { useTween } from '../../core/useTween.ts';

interface RowBarsProps {
  rowLabels: readonly string[];
  /** Each row is a probability vector drawn as a stacked horizontal bar. */
  rows: readonly (readonly number[])[];
  /** Reference vector drawn as an extra bar at the bottom. */
  reference?: readonly number[];
  referenceLabel?: string;
  label: string;
}

const ROW_HEIGHT = 26;
const GAP = 8;
const MIN_SEGMENT_LABEL = 34;

/** Probability vectors as stacked horizontal bars colored by state, so rows can be compared at a glance. */
export function RowBars({ rowLabels, rows, reference, referenceLabel = 'π', label }: RowBarsProps) {
  const size = rows[0]?.length ?? 0;
  const all = reference ? [...rows, reference] : [...rows];
  const shown = useTween(all.flat(), 250);
  const count = all.length;
  const height = count * (ROW_HEIGHT + GAP) + (reference ? GAP * 2 : 0) + 8;
  return (
    <ChartSvg
      label={label}
      aspect={height / 600}
      minHeight={height}
      maxHeight={height}
      margins={{ top: 4, right: 10, bottom: 4, left: 74 }}
    >
      {(box) => (
        <>
          {all.map((_, r) => {
            const isReference = reference !== undefined && r === count - 1;
            const y = box.inner.top + r * (ROW_HEIGHT + GAP) + (isReference ? GAP * 2 : 0);
            let offset = 0;
            return (
              <g key={r} aria-hidden="true">
                <text
                  x={box.inner.left - 8}
                  y={y + ROW_HEIGHT / 2}
                  dy="0.34em"
                  textAnchor="end"
                  className={styles.label}
                >
                  {isReference ? referenceLabel : rowLabels[r]}
                </text>
                {Array.from({ length: size }, (_, j) => {
                  const value = Math.max(0, shown[r * size + j] ?? 0);
                  const x = box.inner.left + offset * box.inner.width;
                  const width = value * box.inner.width;
                  offset += value;
                  return (
                    <g key={j}>
                      <rect
                        x={x}
                        y={y}
                        width={Math.max(0, width - 1)}
                        height={ROW_HEIGHT}
                        fill={seriesColor(j)}
                        fillOpacity={isReference ? 0.45 : 0.8}
                        stroke={isReference ? 'var(--color-text)' : 'none'}
                        strokeDasharray={isReference ? '3 2' : undefined}
                      />
                      {width >= MIN_SEGMENT_LABEL && (
                        <text
                          x={x + width / 2}
                          y={y + ROW_HEIGHT / 2}
                          dy="0.34em"
                          textAnchor="middle"
                          className={styles.label}
                          style={{ fontSize: '10px' }}
                        >
                          {value.toFixed(2)}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            );
          })}
        </>
      )}
    </ChartSvg>
  );
}
