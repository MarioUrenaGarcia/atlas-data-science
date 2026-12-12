import { scaleBand, scaleLinear } from 'd3-scale';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import styles from '../../core/svg/svg.module.css';
import { useTween } from '../../core/useTween.ts';

export interface BarSeries {
  /** One value per group. */
  values: readonly number[];
  color: string;
  opacity?: number;
}

interface GroupedBarsProps {
  groups: readonly string[];
  series: readonly BarSeries[];
  /** Reference value per group and series, drawn as a dashed tick over each bar. */
  references?: readonly (readonly number[])[];
  /** Single reference per group spanning the whole group. */
  groupReferences?: readonly number[];
  yMax?: number;
  label: string;
  yLabel?: string;
  aspect?: number;
  minHeight?: number;
  maxHeight?: number;
  /** Highlights one group with a background band. */
  highlight?: number | null;
  format?: (value: number) => string;
}

/** Bars grouped by category with optional dashed reference ticks, for comparing frequencies with theory. */
export function GroupedBars({
  groups,
  series,
  references,
  groupReferences,
  yMax = 1,
  label,
  yLabel,
  aspect = 0.4,
  minHeight = 180,
  maxHeight = 300,
  highlight = null,
  format,
}: GroupedBarsProps) {
  const flat = series.flatMap((s) => groups.map((_, g) => s.values[g] ?? 0));
  const shown = useTween(flat, 200);
  return (
    <ChartSvg
      label={label}
      aspect={aspect}
      minHeight={minHeight}
      maxHeight={maxHeight}
      margins={{ left: yLabel ? 58 : 46, bottom: 30, top: 10, right: 10 }}
    >
      {(box) => {
        const x = scaleBand<number>()
          .domain(groups.map((_, i) => i))
          .range([box.inner.left, box.inner.left + box.inner.width])
          .paddingInner(0.22)
          .paddingOuter(0.12);
        const y = scaleLinear()
          .domain([0, yMax])
          .range([box.inner.top + box.inner.height, box.inner.top]);
        const band = x.bandwidth();
        const barWidth = band / Math.max(1, series.length);
        const baseline = box.inner.top + box.inner.height;
        return (
          <>
            <Axis
              scale={y}
              orientation="left"
              position={box.inner.left}
              gridLength={box.inner.width}
              ticks={4}
              format={format}
              label={yLabel}
            />
            <line
              x1={box.inner.left}
              x2={box.inner.left + box.inner.width}
              y1={baseline}
              y2={baseline}
              stroke="var(--data-axis)"
            />
            {groups.map((group, g) => {
              const left = x(g) ?? 0;
              const groupReference = groupReferences?.[g];
              return (
                <g key={`${group}-${g}`} aria-hidden="true">
                  {highlight === g && (
                    <rect
                      x={left - band * 0.08}
                      y={box.inner.top}
                      width={band * 1.16}
                      height={box.inner.height}
                      fill="var(--color-text)"
                      fillOpacity={0.06}
                    />
                  )}
                  {series.map((s, k) => {
                    const value = Math.min(yMax, Math.max(0, shown[k * groups.length + g] ?? 0));
                    const reference = references?.[k]?.[g];
                    return (
                      <g key={k}>
                        <rect
                          x={left + k * barWidth + 1}
                          y={y(value)}
                          width={Math.max(1, barWidth - 2)}
                          height={baseline - y(value)}
                          fill={s.color}
                          fillOpacity={s.opacity ?? 0.8}
                        />
                        {reference !== undefined && Number.isFinite(reference) && (
                          <line
                            x1={left + k * barWidth - 1}
                            x2={left + (k + 1) * barWidth + 1}
                            y1={y(Math.min(yMax, reference))}
                            y2={y(Math.min(yMax, reference))}
                            stroke="var(--color-text)"
                            strokeWidth={2}
                            strokeDasharray="4 3"
                          />
                        )}
                      </g>
                    );
                  })}
                  {groupReference !== undefined && Number.isFinite(groupReference) && (
                    <line
                      x1={left - 4}
                      x2={left + band + 4}
                      y1={y(Math.min(yMax, groupReference))}
                      y2={y(Math.min(yMax, groupReference))}
                      stroke="var(--color-text)"
                      strokeWidth={2}
                      strokeDasharray="4 3"
                    />
                  )}
                  <text
                    x={left + band / 2}
                    y={baseline + 16}
                    textAnchor="middle"
                    className={styles.label}
                  >
                    {group}
                  </text>
                </g>
              );
            })}
          </>
        );
      }}
    </ChartSvg>
  );
}
