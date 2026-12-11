import { scaleLinear } from 'd3-scale';
import type { ReactNode } from 'react';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { LABEL_HALO } from '../../shared/EstimateHistogram.tsx';

export interface BandSeries {
  values: readonly number[];
  lower?: readonly number[];
  upper?: readonly number[];
  color: string;
  dashed?: boolean;
  width?: number;
  opacity?: number;
}

interface TimeChartProps {
  label: string;
  /** Number of time steps on the horizontal axis. */
  length: number;
  series: readonly BandSeries[];
  yDomain: [number, number];
  xLabel: string;
  yLabel?: string;
  format?: (v: number) => string;
  /** Horizontal reference lines. */
  references?: readonly { value: number; color: string; label?: string }[];
  children?: (scales: { x: (v: number) => number; y: (v: number) => number }) => ReactNode;
  aspect?: number;
}

/** Lines over time with optional confidence bands, used by the online experiment views. */
export function TimeChart({
  label,
  length,
  series,
  yDomain,
  xLabel,
  yLabel,
  format,
  references = [],
  children,
  aspect = 0.42,
}: TimeChartProps) {
  return (
    <ChartSvg
      label={label}
      aspect={aspect}
      minHeight={200}
      maxHeight={320}
      margins={{ left: 60, bottom: 42, top: 12, right: 16 }}
    >
      {(box) => {
        const x = scaleLinear()
          .domain([1, Math.max(2, length)])
          .range([box.inner.left, box.inner.left + box.inner.width]);
        const y = scaleLinear()
          .domain(yDomain)
          .range([box.inner.top + box.inner.height, box.inner.top]);
        const clampY = (v: number) => y(Math.max(yDomain[0], Math.min(yDomain[1], v)));
        return (
          <g>
            <Axis
              scale={y}
              orientation="left"
              position={box.inner.left}
              gridLength={box.inner.width}
              ticks={5}
              {...(format ? { format } : {})}
              {...(yLabel ? { label: yLabel } : {})}
            />
            <Axis
              scale={x}
              orientation="bottom"
              position={box.inner.top + box.inner.height}
              ticks={Math.min(8, length)}
              label={xLabel}
            />
            {references.map((r, i) => (
              <g key={i}>
                <line
                  x1={box.inner.left}
                  x2={box.inner.left + box.inner.width}
                  y1={clampY(r.value)}
                  y2={clampY(r.value)}
                  stroke={r.color}
                  strokeWidth={1.5}
                  strokeDasharray="5 4"
                />
                {r.label && (
                  <text
                    x={box.inner.left + box.inner.width - 4}
                    y={clampY(r.value) - 5}
                    textAnchor="end"
                    fontSize={11}
                    fill="var(--color-text-muted)"
                    style={LABEL_HALO}
                  >
                    {r.label}
                  </text>
                )}
              </g>
            ))}
            {series.map((s, k) => (
              <g key={k}>
                {s.lower && s.upper && s.values.length > 1 && (
                  <path
                    d={
                      s.upper
                        .map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i + 1)},${clampY(v)}`)
                        .join(' ') +
                      ' ' +
                      [...s.lower]
                        .map((v, i) => ({ v, i }))
                        .reverse()
                        .map(({ v, i }) => `L${x(i + 1)},${clampY(v)}`)
                        .join(' ') +
                      ' Z'
                    }
                    fill={s.color}
                    fillOpacity={0.15}
                  />
                )}
                <path
                  d={s.values
                    .map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i + 1)},${clampY(v)}`)
                    .join(' ')}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={s.width ?? 2.5}
                  strokeOpacity={s.opacity ?? 1}
                  strokeDasharray={s.dashed ? '5 4' : undefined}
                />
              </g>
            ))}
            {children?.({ x, y: clampY })}
          </g>
        );
      }}
    </ChartSvg>
  );
}
