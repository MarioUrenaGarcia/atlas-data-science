import { area } from 'd3-shape';
import type { ReactNode } from 'react';
import { DATA_COLORS } from '../../core/colors.ts';
import type { ChartBox } from '../../core/svg/chartBox.ts';
import { SeriesChart, type Series } from '../../shared/SeriesChart.tsx';

export interface Band {
  /** First time index of the band (1-based, like the series). */
  start: number;
  lower: readonly number[];
  upper: readonly number[];
  opacity: number;
}

interface FanChartProps {
  label: string;
  series: readonly Series[];
  bands?: readonly Band[];
  xDomain: [number, number];
  yDomain: [number, number];
  xLabel: string;
  yLabel: string;
  aspect?: number;
  children?: (scales: {
    x: (v: number) => number;
    y: (v: number) => number;
    box: ChartBox;
  }) => ReactNode;
}

/** Observed series, fitted values and forecasts with shaded prediction intervals. */
export function FanChart({
  label,
  series,
  bands = [],
  xDomain,
  yDomain,
  xLabel,
  yLabel,
  aspect,
  children,
}: FanChartProps) {
  return (
    <SeriesChart
      label={label}
      series={series}
      xDomain={xDomain}
      yDomain={yDomain}
      xLabel={xLabel}
      yLabel={yLabel}
      aspect={aspect}
    >
      {(scales) => (
        <>
          {bands.map((band, i) => {
            const points = band.lower.map((lo, j) => ({
              x: band.start + j,
              lo,
              hi: band.upper[j] ?? lo,
            }));
            const path = area<{ x: number; lo: number; hi: number }>()
              .x((p) => scales.x(p.x))
              .y0((p) => scales.y(Math.max(yDomain[0], Math.min(yDomain[1], p.lo))))
              .y1((p) => scales.y(Math.max(yDomain[0], Math.min(yDomain[1], p.hi))))(points);
            return path ? (
              <path
                key={i}
                d={path}
                fill={DATA_COLORS.secondary}
                fillOpacity={band.opacity}
                stroke="none"
                aria-hidden="true"
              />
            ) : null;
          })}
          {children?.(scales)}
        </>
      )}
    </SeriesChart>
  );
}
