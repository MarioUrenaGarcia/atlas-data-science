import type { ReactNode } from 'react';
import type { LinearWeights } from '../../../lib/ml/linear.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import svgStyles from '../../core/svg/svg.module.css';

export interface PlanePoint {
  x: number;
  y: number;
  label: number;
}

export interface PlaneLine {
  w: LinearWeights;
  /** The line is w0 + w1 x + w2 y = level. */
  level?: number;
  color: string;
  width?: number;
  dashed?: boolean;
}

export interface PlaneScales {
  x: (value: number) => number;
  y: (value: number) => number;
}

export interface PlaneDomain {
  x: [number, number];
  y: [number, number];
}

interface ClassifierPlaneProps {
  points: readonly PlanePoint[];
  domain: PlaneDomain;
  /** Class drawn in each background cell, or null for no background. */
  region?: ((x: number, y: number) => number | null) | null;
  /** Opacity of each background cell in [0, 1], for confidence shading. */
  regionStrength?: ((x: number, y: number) => number) | null;
  lines?: readonly PlaneLine[];
  /** Indices of points drawn with a ring, such as misclassified ones. */
  ringed?: ReadonlySet<number>;
  /** Index of a point drawn larger, such as the one used in an update. */
  focus?: number | null;
  label: string;
  /** Expands the domain so one unit has the same length on both axes, keeping circles round. */
  equalAspect?: boolean;
  children?: (scales: PlaneScales) => ReactNode;
}

const CELLS_X = 48;
const CELLS_Y = 36;
const POINT_RADIUS = 4.5;
const REGION_OPACITY = 0.28;

/** Domain enlarged around its center so x and y units have the same length in a box of the given size. */
function squareDomain(domain: PlaneDomain, width: number, height: number): PlaneDomain {
  const xr = domain.x[1] - domain.x[0];
  const yr = domain.y[1] - domain.y[0];
  const unit = Math.max(xr / Math.max(1, width), yr / Math.max(1, height));
  const cx = (domain.x[0] + domain.x[1]) / 2;
  const cy = (domain.y[0] + domain.y[1]) / 2;
  const hx = (unit * width) / 2;
  const hy = (unit * height) / 2;
  return { x: [cx - hx, cx + hx], y: [cy - hy, cy + hy] };
}

/** Intersection of the line w0 + w1 x + w2 y = level with the rectangle of the domain. */
function clipLine(
  w: LinearWeights,
  level: number,
  domain: PlaneDomain,
): [number, number, number, number] | null {
  const [w0, w1, w2] = w;
  const c = level - w0;
  const candidates: [number, number][] = [];
  if (Math.abs(w2) > 1e-12) {
    for (const x of domain.x) {
      const y = (c - w1 * x) / w2;
      if (y >= domain.y[0] - 1e-9 && y <= domain.y[1] + 1e-9) candidates.push([x, y]);
    }
  }
  if (Math.abs(w1) > 1e-12) {
    for (const y of domain.y) {
      const x = (c - w2 * y) / w1;
      if (x >= domain.x[0] - 1e-9 && x <= domain.x[1] + 1e-9) candidates.push([x, y]);
    }
  }
  if (candidates.length < 2) return null;
  const [a, b] = [candidates[0], candidates[candidates.length - 1]];
  if (!a || !b) return null;
  return [a[0], a[1], b[0], b[1]];
}

/**
 * Two-dimensional plane of a classifier: points colored by class, optional
 * background colored by the predicted class, lines of the form w . (1, x, y) =
 * level for boundaries and contours, and rings on chosen points.
 */
export function ClassifierPlane({
  points,
  domain: givenDomain,
  region = null,
  regionStrength = null,
  lines = [],
  ringed,
  focus = null,
  label,
  equalAspect = false,
  children,
}: ClassifierPlaneProps) {
  return (
    <ChartSvg label={label} aspect={0.75} minHeight={260} maxHeight={460}>
      {(box) => {
        const { left, top, width, height } = box.inner;
        const domain = equalAspect ? squareDomain(givenDomain, width, height) : givenDomain;
        const x = (v: number) => left + ((v - domain.x[0]) / (domain.x[1] - domain.x[0])) * width;
        const y = (v: number) =>
          top + height - ((v - domain.y[0]) / (domain.y[1] - domain.y[0])) * height;
        const cw = width / CELLS_X;
        const ch = height / CELLS_Y;
        return (
          <>
            {region &&
              Array.from({ length: CELLS_X * CELLS_Y }, (_, k) => {
                const i = k % CELLS_X;
                const j = Math.floor(k / CELLS_X);
                const cx = domain.x[0] + ((i + 0.5) / CELLS_X) * (domain.x[1] - domain.x[0]);
                const cy = domain.y[0] + ((j + 0.5) / CELLS_Y) * (domain.y[1] - domain.y[0]);
                const cls = region(cx, cy);
                if (cls === null) return null;
                const strength = regionStrength ? regionStrength(cx, cy) : 1;
                return (
                  <rect
                    key={k}
                    x={Math.round(left + i * cw)}
                    y={Math.round(top + height - (j + 1) * ch)}
                    width={Math.round(left + (i + 1) * cw) - Math.round(left + i * cw)}
                    height={
                      Math.round(top + height - j * ch) - Math.round(top + height - (j + 1) * ch)
                    }
                    shapeRendering="crispEdges"
                    fill={seriesColor(cls)}
                    opacity={REGION_OPACITY * strength}
                  />
                );
              })}
            <rect
              x={left}
              y={top}
              width={width}
              height={height}
              fill="none"
              stroke={DATA_COLORS.grid}
            />
            {lines.map((line, k) => {
              const seg = clipLine(line.w, line.level ?? 0, domain);
              if (!seg) return null;
              return (
                <line
                  key={k}
                  x1={x(seg[0])}
                  y1={y(seg[1])}
                  x2={x(seg[2])}
                  y2={y(seg[3])}
                  stroke={line.color}
                  strokeWidth={line.width ?? 2}
                  strokeDasharray={line.dashed ? '6 4' : undefined}
                />
              );
            })}
            {points.map((p, k) => (
              <circle
                key={k}
                cx={x(p.x)}
                cy={y(p.y)}
                r={focus === k ? POINT_RADIUS * 1.8 : POINT_RADIUS}
                fill={seriesColor(p.label)}
                stroke={ringed?.has(k) || focus === k ? DATA_COLORS.text : 'var(--color-surface)'}
                strokeWidth={ringed?.has(k) || focus === k ? 2 : 1}
              />
            ))}
            {[domain.x[0], (domain.x[0] + domain.x[1]) / 2, domain.x[1]].map((v) => (
              <text
                key={`x${v}`}
                className={svgStyles.tickLabel}
                x={x(v)}
                y={top + height + 14}
                textAnchor="middle"
              >
                {v.toFixed(1)}
              </text>
            ))}
            {[domain.y[0], (domain.y[0] + domain.y[1]) / 2, domain.y[1]].map((v) => (
              <text
                key={`y${v}`}
                className={svgStyles.tickLabel}
                x={left - 6}
                y={y(v)}
                textAnchor="end"
                dominantBaseline="middle"
              >
                {v.toFixed(1)}
              </text>
            ))}
            {children?.({ x, y })}
          </>
        );
      }}
    </ChartSvg>
  );
}
