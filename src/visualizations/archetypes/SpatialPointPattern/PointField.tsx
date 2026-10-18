import type { Point2 } from '../../../lib/stochastic/spatial.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';

export interface FieldPoint extends Point2 {
  color?: string;
  faded?: boolean;
}

interface PointFieldProps {
  points: readonly FieldPoint[];
  label: string;
  /** Relative intensity in [0, 1] at each position, drawn as a shaded background. */
  shade?: ((x: number, y: number) => number) | null;
  /** Number of quadrats per side; their counts are written in each cell. */
  cells?: number;
  counts?: readonly number[];
  title?: string;
  minHeight?: number;
  maxHeight?: number;
}

const SHADE_RESOLUTION = 24;

/**
 * Points in the unit square, with an optional intensity shading and an
 * optional grid of quadrats labelled with their counts.
 */
export function PointField({
  points,
  label,
  shade = null,
  cells = 0,
  counts = [],
  minHeight = 220,
  maxHeight = 340,
}: PointFieldProps) {
  return (
    <ChartSvg
      label={label}
      aspect={1}
      minHeight={minHeight}
      maxHeight={maxHeight}
      margins={{ left: 8, right: 8, top: 8, bottom: 8 }}
    >
      {(box) => {
        const side = Math.min(box.inner.width, box.inner.height);
        const left = box.inner.left + (box.inner.width - side) / 2;
        const top = box.inner.top;
        const px = (x: number) => left + x * side;
        const py = (y: number) => top + (1 - y) * side;
        const cell = side / SHADE_RESOLUTION;
        return (
          <g aria-hidden="true">
            <rect
              x={left}
              y={top}
              width={side}
              height={side}
              fill="none"
              stroke={DATA_COLORS.muted}
            />
            {shade &&
              Array.from({ length: SHADE_RESOLUTION * SHADE_RESOLUTION }, (_, k) => {
                const i = k % SHADE_RESOLUTION;
                const j = Math.floor(k / SHADE_RESOLUTION);
                const value = shade((i + 0.5) / SHADE_RESOLUTION, (j + 0.5) / SHADE_RESOLUTION);
                return (
                  <rect
                    key={k}
                    x={left + i * cell}
                    y={top + (SHADE_RESOLUTION - 1 - j) * cell}
                    width={cell + 0.5}
                    height={cell + 0.5}
                    fill={DATA_COLORS.secondary}
                    opacity={0.05 + 0.4 * Math.max(0, Math.min(1, value))}
                  />
                );
              })}
            {cells > 0 &&
              Array.from({ length: cells - 1 }, (_, k) => (
                <g key={`g${k}`}>
                  <line
                    x1={left + ((k + 1) * side) / cells}
                    x2={left + ((k + 1) * side) / cells}
                    y1={top}
                    y2={top + side}
                    stroke={DATA_COLORS.grid}
                  />
                  <line
                    y1={top + ((k + 1) * side) / cells}
                    y2={top + ((k + 1) * side) / cells}
                    x1={left}
                    x2={left + side}
                    stroke={DATA_COLORS.grid}
                  />
                </g>
              ))}
            {points.map((point, k) => (
              <circle
                key={k}
                cx={px(point.x)}
                cy={py(point.y)}
                r={point.faded ? 2 : 3}
                fill={point.color ?? DATA_COLORS.primary}
                opacity={point.faded ? 0.25 : 0.9}
              />
            ))}
            {cells > 0 &&
              counts.map((count, index) => {
                const column = index % cells;
                const row = Math.floor(index / cells);
                return (
                  <text
                    key={`c${index}`}
                    x={left + (column + 0.5) * (side / cells)}
                    y={top + side - row * (side / cells) - 6}
                    textAnchor="middle"
                    fontSize={11}
                    fill={DATA_COLORS.text}
                  >
                    {count}
                  </text>
                );
              })}
          </g>
        );
      }}
    </ChartSvg>
  );
}
