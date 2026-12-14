import { scaleLinear } from 'd3-scale';
import type { ReactNode } from 'react';
import { DATA_COLORS } from '../../core/colors.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';

interface HeatGridProps {
  label: string;
  /** values[column][row], already normalized to [0, 1]. */
  values: readonly (readonly number[])[];
  xDomain: [number, number];
  yDomain: [number, number];
  xLabel: string;
  yLabel: string;
  /** Columns drawn so far (the rest stay empty). */
  columns?: number;
  overlay?: (scales: { x: (v: number) => number; y: (v: number) => number }) => ReactNode;
}

/**
 * Time-frequency (or time-scale) image drawn as a grid of cells whose
 * opacity encodes the normalized power, in the primary data color.
 */
export function HeatGrid({
  label,
  values,
  xDomain,
  yDomain,
  xLabel,
  yLabel,
  columns,
  overlay,
}: HeatGridProps) {
  const nCols = values.length;
  const nRows = values[0]?.length ?? 0;
  const shown = columns ?? nCols;
  return (
    <ChartSvg
      label={label}
      aspect={0.45}
      minHeight={200}
      maxHeight={360}
      margins={{ left: 62, bottom: 46 }}
    >
      {(box) => {
        const { left, top, width, height } = box.inner;
        const x = scaleLinear()
          .domain(xDomain)
          .range([left, left + width]);
        const y = scaleLinear()
          .domain(yDomain)
          .range([top + height, top]);
        const cw = width / Math.max(1, nCols);
        const ch = height / Math.max(1, nRows);
        return (
          <>
            <rect
              x={left}
              y={top}
              width={width}
              height={height}
              fill={DATA_COLORS.grid}
              opacity={0.15}
            />
            {values
              .slice(0, shown)
              .map((col, i) =>
                col.map((v, j) =>
                  v > 0.02 ? (
                    <rect
                      key={`${i}-${j}`}
                      x={left + i * cw}
                      y={top + height - (j + 1) * ch}
                      width={cw + 0.4}
                      height={ch + 0.4}
                      fill={DATA_COLORS.primary}
                      fillOpacity={Math.min(1, v)}
                    />
                  ) : null,
                ),
              )}
            <Axis scale={y} orientation="left" position={left} ticks={5} label={yLabel} />
            <Axis scale={x} orientation="bottom" position={top + height} ticks={6} label={xLabel} />
            {overlay?.({ x, y })}
          </>
        );
      }}
    </ChartSvg>
  );
}
