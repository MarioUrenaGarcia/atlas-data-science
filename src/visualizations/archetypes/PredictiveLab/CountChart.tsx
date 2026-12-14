import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';

export interface PmfSeries {
  key: string;
  values: readonly number[];
  color: string;
  /** Hollow markers for a comparison distribution. */
  hollow?: boolean;
}

interface CountChartProps {
  label: string;
  xLabel: string;
  /** Relative frequencies of the simulated values 0, 1, ..., n. */
  frequencies: readonly number[];
  barColor: string;
  series: readonly PmfSeries[];
  yMax: number;
  /** Optional vertical mark, such as an observed statistic. */
  mark?: { at: number; color: string } | null;
}

const BAR_GAP = 0.12;

/**
 * Bars for simulated relative frequencies over the integers 0..n, with
 * exact probability mass functions drawn as dots on stems.
 */
export function CountChart({
  label,
  xLabel,
  frequencies,
  barColor,
  series,
  yMax,
  mark = null,
}: CountChartProps) {
  const n = frequencies.length - 1;
  return (
    <FunctionPlot
      label={label}
      xDomain={[-0.5, n + 0.5]}
      yDomain={[0, yMax]}
      xLabel={xLabel}
      minHeight={200}
      maxHeight={300}
      curves={[]}
      background={({ x, y }) => (
        <g aria-hidden="true">
          {frequencies.map((f, k) =>
            f > 0 ? (
              <rect
                key={k}
                x={x(k - 0.5 + BAR_GAP)}
                width={x(1 - 2 * BAR_GAP) - x(0)}
                y={y(f)}
                height={y(0) - y(f)}
                fill={barColor}
                opacity={0.45}
              />
            ) : null,
          )}
        </g>
      )}
    >
      {({ x, y, box }) => (
        <g aria-hidden="true">
          {series.map((s, j) =>
            s.values.map((p, k) => {
              const cx = x(k + (j - (series.length - 1) / 2) * 0.18);
              return (
                <g key={`${s.key}-${k}`}>
                  <line x1={cx} x2={cx} y1={y(0)} y2={y(p)} stroke={s.color} strokeWidth={1.5} />
                  <circle
                    cx={cx}
                    cy={y(p)}
                    r={3.5}
                    fill={s.hollow ? 'var(--color-surface)' : s.color}
                    stroke={s.color}
                    strokeWidth={1.5}
                  />
                </g>
              );
            }),
          )}
          {mark && (
            <line
              x1={x(mark.at)}
              x2={x(mark.at)}
              y1={box.inner.top}
              y2={y(0)}
              stroke={mark.color}
              strokeWidth={2.5}
            />
          )}
        </g>
      )}
    </FunctionPlot>
  );
}
