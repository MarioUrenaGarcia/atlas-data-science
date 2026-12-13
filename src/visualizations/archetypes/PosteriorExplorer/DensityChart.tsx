import { scaleLinear, type ScaleLinear } from 'd3-scale';
import type { ReactNode } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { CurvePath, type XY } from '../../core/svg/CurvePath.tsx';
import svgStyles from '../../core/svg/svg.module.css';

export interface DensityCurve {
  key: string;
  points: readonly XY[];
  color: string;
  dashed?: boolean;
  fill?: boolean;
  width?: number;
}

export interface Shading {
  points: readonly XY[];
  from: number;
  to: number;
  color: string;
}

export interface Marker {
  x: number;
  color: string;
  label?: string;
}

export interface Scales {
  x: ScaleLinear<number, number>;
  y: ScaleLinear<number, number>;
  top: number;
  left: number;
  width: number;
}

interface DensityChartProps {
  label: string;
  curves: readonly DensityCurve[];
  yMax: number;
  yLabel?: string;
  shading?: Shading | null;
  markers?: readonly Marker[];
  /** Space reserved above the plot, in pixels, for extra drawings such as interval strips. */
  topBand?: number;
  extra?: (scales: Scales) => ReactNode;
}

/** Restricts a curve to [from, to], adding the exact end points so the shaded area has straight sides. */
function slice(points: readonly XY[], from: number, to: number): XY[] {
  const inside = points.filter((point) => point.x > from && point.x < to);
  const edge = (x: number): XY => {
    const right = points.findIndex((point) => point.x >= x);
    const p1 = points[Math.max(0, right)] ?? { x, y: 0 };
    const p0 = points[Math.max(0, right - 1)] ?? p1;
    const t = p1.x === p0.x ? 0 : (x - p0.x) / (p1.x - p0.x);
    return { x, y: p0.y + t * (p1.y - p0.y) };
  };
  return [edge(from), ...inside, edge(to)];
}

/** Densities over p in [0, 1] with an optional shaded interval and vertical markers. */
export function DensityChart({
  label,
  curves,
  yMax,
  yLabel = 'densidad',
  shading = null,
  markers = [],
  topBand = 0,
  extra,
}: DensityChartProps) {
  return (
    <ChartSvg label={label} aspect={0.5} minHeight={240 + topBand} maxHeight={360 + topBand}>
      {(box) => {
        const top = box.inner.top + topBand;
        const x = scaleLinear()
          .domain([0, 1])
          .range([box.inner.left, box.inner.left + box.inner.width]);
        const y = scaleLinear()
          .domain([0, yMax])
          .range([box.inner.top + box.inner.height, top]);
        return (
          <>
            <Axis
              scale={y}
              orientation="left"
              position={box.inner.left}
              gridLength={box.inner.width}
              ticks={4}
              label={yLabel}
            />
            <Axis
              scale={x}
              orientation="bottom"
              position={box.inner.top + box.inner.height}
              ticks={5}
              label="p"
              format={(value) => formatNumber(value, 1)}
            />
            {shading && (
              <CurvePath
                points={slice(shading.points, shading.from, shading.to)}
                xScale={x}
                yScale={y}
                color={shading.color}
                width={0}
                fill
                fillOpacity={0.3}
                animate={false}
              />
            )}
            {curves.map((curve) => (
              <CurvePath
                key={curve.key}
                points={curve.points}
                xScale={x}
                yScale={y}
                color={curve.color}
                dashed={curve.dashed}
                fill={curve.fill}
                fillOpacity={0.15}
                width={curve.width ?? 2.5}
                animate={false}
              />
            ))}
            <g aria-hidden="true">
              {markers.map((marker) => (
                <g key={`${marker.label ?? ''}${marker.x}`}>
                  <line
                    x1={x(marker.x)}
                    x2={x(marker.x)}
                    y1={y(0)}
                    y2={top}
                    stroke={marker.color}
                    strokeDasharray="4 3"
                    strokeWidth={1.5}
                  />
                  {marker.label && (
                    <text
                      x={x(marker.x) + 4}
                      y={top + 12}
                      className={svgStyles.label}
                      fill={DATA_COLORS.text}
                    >
                      {marker.label}
                    </text>
                  )}
                </g>
              ))}
            </g>
            {extra?.({ x, y, top: box.inner.top, left: box.inner.left, width: box.inner.width })}
          </>
        );
      }}
    </ChartSvg>
  );
}
