import { scaleLinear, type ScaleLinear } from 'd3-scale';
import type { ReactNode } from 'react';
import { DATA_COLORS } from '../../core/colors.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { CLASS_COLORS, type ForestScenario } from './shared.ts';

/** Cells per side of the background grid that shades the predicted class. */
const GRID_CELLS = 40;
const REGION_OPACITY = 0.22;
const POINT_RADIUS = 3.6;

export interface PlaneMark {
  x: number;
  y: number;
  label: number;
  /** Radius multiplier; bootstrap multiplicities draw larger points. */
  scale?: number;
  /** Drawn as a ring: a point left out of the current sample. */
  hollow?: boolean;
  /** A cross over the point: the model misclassifies it. */
  wrong?: boolean;
}

interface ForestPlaneProps {
  scenario: ForestScenario;
  label: string;
  points: readonly PlaneMark[];
  /** Share of votes for class 1 at a location of the plane; shades the regions when given. */
  share?: ((x1: number, x2: number) => number) | null;
  /** Extra marks drawn above the regions and below the points. */
  overlay?: (x: ScaleLinear<number, number>, y: ScaleLinear<number, number>) => ReactNode;
  /** Marks drawn above the points. */
  top?: (x: ScaleLinear<number, number>, y: ScaleLinear<number, number>) => ReactNode;
  aspect?: number;
  minHeight?: number;
  /** Names of the two plotted variables; defaults to the scenario names. */
  axes?: readonly [string, string];
}

/**
 * Two-class plane: the background shows the class voted at each location,
 * stronger where the vote is more lopsided, and the points carry their true
 * class color.
 */
export function ForestPlane({
  scenario,
  label,
  points,
  share,
  overlay,
  top,
  aspect = 0.7,
  minHeight = 260,
  axes,
}: ForestPlaneProps) {
  const { window } = scenario;
  const names = axes ?? [scenario.names[0] ?? 'x₁', scenario.names[1] ?? 'x₂'];
  return (
    <ChartSvg
      label={label}
      aspect={aspect}
      minHeight={minHeight}
      maxHeight={480}
      margins={{ left: 46 }}
    >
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
        if (share) {
          for (let i = 0; i < GRID_CELLS; i += 1) {
            for (let j = 0; j < GRID_CELLS; j += 1) {
              const s = share(
                x.invert(box.inner.left + (i + 0.5) * cellW),
                y.invert(box.inner.top + (j + 0.5) * cellH),
              );
              cells.push(
                <rect
                  key={`${i}-${j}`}
                  x={box.inner.left + i * cellW}
                  y={box.inner.top + j * cellH}
                  width={cellW + 0.5}
                  height={cellH + 0.5}
                  fill={CLASS_COLORS[s >= 0.5 ? 1 : 0]}
                  fillOpacity={REGION_OPACITY * (0.25 + 0.75 * Math.abs(2 * s - 1))}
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
              label={names[1]}
            />
            <Axis
              scale={x}
              orientation="bottom"
              position={box.inner.top + box.inner.height}
              ticks={6}
              label={names[0]}
            />
            {overlay?.(x, y)}
            <g aria-hidden="true">
              {points.map((point, index) => {
                const cx = x(point.x);
                const cy = y(point.y);
                const r = POINT_RADIUS * (point.scale ?? 1);
                const color = CLASS_COLORS[point.label === 1 ? 1 : 0];
                return (
                  <g key={index}>
                    <circle
                      cx={cx}
                      cy={cy}
                      r={r}
                      fill={point.hollow ? 'none' : color}
                      fillOpacity={0.9}
                      stroke={point.hollow ? color : DATA_COLORS.text}
                      strokeWidth={point.hollow ? 1.6 : 0.6}
                    />
                    {point.wrong && (
                      <path
                        d={`M${cx - 5},${cy - 5}L${cx + 5},${cy + 5}M${cx - 5},${cy + 5}L${cx + 5},${cy - 5}`}
                        stroke={DATA_COLORS.text}
                        strokeWidth={1.6}
                      />
                    )}
                  </g>
                );
              })}
            </g>
            {top?.(x, y)}
          </>
        );
      }}
    </ChartSvg>
  );
}

/** Marker of the probe point with its name written beside it. */
export function ProbeMark({ cx, cy, text }: { cx: number; cy: number; text: string }) {
  return (
    <g aria-hidden="true">
      <circle cx={cx} cy={cy} r={8} fill="none" stroke={DATA_COLORS.highlight} strokeWidth={3} />
      <circle cx={cx} cy={cy} r={2.5} fill={DATA_COLORS.text} />
      <text
        x={cx + 11}
        y={cy - 9}
        fontSize={12}
        fontWeight={600}
        fill={DATA_COLORS.text}
        paintOrder="stroke"
        stroke="var(--color-surface)"
        strokeWidth={3}
      >
        {text}
      </text>
    </g>
  );
}
