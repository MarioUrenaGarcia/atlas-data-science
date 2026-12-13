import { scaleLinear, type ScaleLinear } from 'd3-scale';
import type { ReactNode } from 'react';
import type { ClassPoint, MaybeLabel } from '../../../lib/ml/semisupervised.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { CLASS_COLORS } from './classes.ts';

/** Cells per side of the background grid that shades the predicted class. */
const GRID_CELLS = 36;
const REGION_OPACITY = 0.16;

/** How a point is drawn: unknown label, label given from the start, or label inferred by the method. */
export type PointRole = 'desconocida' | 'dada' | 'inferida';

export interface PlanePoint {
  point: ClassPoint;
  role: PointRole;
  /** Label shown for a known or inferred point. */
  shown: MaybeLabel;
  /** Strength of the shown class in [0, 1]; controls the fill opacity of inferred points. */
  strength?: number;
  emphasized?: boolean;
}

interface ClassPlaneProps {
  window: { x: readonly [number, number]; y: readonly [number, number] };
  points: readonly PlanePoint[];
  /** Probability of class 1 at a location; shades the regions when given. */
  probability?: ((x: number, y: number) => number) | null;
  label: string;
  /** Extra marks drawn above the regions and below the points. */
  overlay?: (x: ScaleLinear<number, number>, y: ScaleLinear<number, number>) => ReactNode;
  aspect?: number;
}

/**
 * Two-class scatter used by the semi-supervised views. Unknown labels are
 * hollow gray circles, labels given from the start are large filled circles,
 * inferred labels are smaller filled circles and an inferred label that
 * contradicts the true class carries a cross.
 */
export function ClassPlane({
  window,
  points,
  probability,
  label,
  overlay,
  aspect = 0.68,
}: ClassPlaneProps) {
  return (
    <ChartSvg label={label} aspect={aspect} minHeight={260} maxHeight={480} margins={{ left: 44 }}>
      {(box) => {
        const x = scaleLinear()
          .domain(window.x)
          .range([box.inner.left, box.inner.left + box.inner.width]);
        const y = scaleLinear()
          .domain(window.y)
          .range([box.inner.top + box.inner.height, box.inner.top]);
        const cellW = box.inner.width / GRID_CELLS;
        const cellH = box.inner.height / GRID_CELLS;
        const cells: ReactNode[] = [];
        if (probability) {
          for (let i = 0; i < GRID_CELLS; i += 1) {
            for (let j = 0; j < GRID_CELLS; j += 1) {
              const cx = x.invert(box.inner.left + (i + 0.5) * cellW);
              const cy = y.invert(box.inner.top + (j + 0.5) * cellH);
              const p = probability(cx, cy);
              cells.push(
                <rect
                  key={`${i}-${j}`}
                  x={box.inner.left + i * cellW}
                  y={box.inner.top + j * cellH}
                  width={cellW}
                  height={cellH}
                  fill={CLASS_COLORS[p >= 0.5 ? 1 : 0]}
                  fillOpacity={REGION_OPACITY * Math.min(1, Math.abs(2 * p - 1) * 1.5 + 0.2)}
                />,
              );
            }
          }
        }
        return (
          <>
            <g aria-hidden="true" shapeRendering="crispEdges">
              {cells}
            </g>
            <Axis
              scale={y}
              orientation="left"
              position={box.inner.left}
              gridLength={box.inner.width}
              ticks={5}
              label="x₂"
            />
            <Axis
              scale={x}
              orientation="bottom"
              position={box.inner.top + box.inner.height}
              ticks={6}
              label="x₁"
            />
            {overlay?.(x, y)}
            <g aria-hidden="true">
              {points.map(({ point, role, shown, strength = 1, emphasized }, index) => {
                const cx = x(point.x);
                const cy = y(point.y);
                if (role === 'desconocida' || shown === null) {
                  return (
                    <circle
                      key={index}
                      cx={cx}
                      cy={cy}
                      r={3.5}
                      fill="none"
                      stroke={DATA_COLORS.muted}
                      strokeWidth={1.2}
                    />
                  );
                }
                const color = CLASS_COLORS[shown];
                const wrong = role === 'inferida' && shown !== point.label;
                return (
                  <g key={index}>
                    {emphasized && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={10}
                        fill="none"
                        stroke={DATA_COLORS.highlight}
                        strokeWidth={2.5}
                      />
                    )}
                    <circle
                      cx={cx}
                      cy={cy}
                      r={role === 'dada' ? 7 : 4.5}
                      fill={color}
                      fillOpacity={role === 'dada' ? 1 : 0.35 + 0.65 * strength}
                      stroke={role === 'dada' ? DATA_COLORS.text : 'none'}
                      strokeWidth={1.5}
                    />
                    {wrong && (
                      <path
                        d={`M${cx - 5},${cy - 5}L${cx + 5},${cy + 5}M${cx - 5},${cy + 5}L${cx + 5},${cy - 5}`}
                        stroke={DATA_COLORS.text}
                        strokeWidth={1.8}
                      />
                    )}
                  </g>
                );
              })}
            </g>
          </>
        );
      }}
    </ChartSvg>
  );
}
