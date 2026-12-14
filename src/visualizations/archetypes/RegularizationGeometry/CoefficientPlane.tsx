import { DATA_COLORS } from '../../core/colors.ts';
import { CartesianPlane, type PlaneScales } from '../../core/svg/CartesianPlane.tsx';
import { DraggablePoint } from '../../core/svg/DraggablePoint.tsx';
import { lossEllipse, penaltyRegion, quadraticLoss, type Point } from './geometry.ts';

/** Factors of the distance from the least squares point of the faint contours, relative to the touching one. */
const CONTOUR_FACTORS = [0.35, 0.7, 1.45, 1.9];
const MIN_EXTENT = 2.4;

export interface PlaneCurve {
  points: readonly Point[];
  color: string;
  dashed?: boolean;
}

interface CoefficientPlaneProps {
  label: string;
  /** Least squares estimate, the center of the loss contours. */
  target: Point;
  rho: number;
  /** Penalized estimate, where a contour touches the constraint region. */
  estimate: Point;
  alpha: number;
  budget: number;
  regionColor: string;
  /** Path of the penalized estimate as lambda grows. */
  path?: readonly Point[];
  extraCurves?: readonly PlaneCurve[];
  /** Shaded polygons drawn under everything else, such as the corner zones of the lasso. */
  zones?: readonly (readonly Point[])[];
  zoneColor?: string;
  names: [string, string];
  onDrag?: (point: Point) => void;
}

function polyline(plane: PlaneScales, points: readonly Point[]): string {
  return points.map(([a, b]) => `${plane.x(a).toFixed(1)},${plane.y(b).toFixed(1)}`).join(' ');
}

/**
 * The plane of two coefficients with the elliptic contours of the least
 * squares loss around its minimum and the region allowed by the penalty
 * around the origin. The penalized estimate is the point where the
 * smallest contour that reaches the region touches it.
 */
export function CoefficientPlane({ label, target, rho, estimate, alpha, budget, regionColor, path, extraCurves = [], zones = [], zoneColor = DATA_COLORS.highlight, names, onDrag }: CoefficientPlaneProps) {
  const touching = quadraticLoss(estimate, target, rho);
  const reference = touching > 1e-6 ? touching : 0.15;
  const extent = Math.max(MIN_EXTENT, Math.abs(target[0]) + 0.9, Math.abs(target[1]) + 0.9);
  const region = penaltyRegion(alpha, budget);
  return (
    <CartesianPlane extent={extent} label={label} interactive={Boolean(onDrag)} aspect={0.82} grid>
      {(plane) => (
        <>
          <g aria-hidden="true">
            {zones.map((zone, k) => (
              <polygon key={`z${k}`} points={polyline(plane, zone)} fill={zoneColor} fillOpacity={0.12} />
            ))}
            {budget > 0 && <polygon points={polyline(plane, region)} fill={regionColor} fillOpacity={0.18} stroke={regionColor} strokeWidth={2} />}
            {CONTOUR_FACTORS.map((factor) => (
              <polyline
                key={factor}
                points={polyline(plane, lossEllipse(target, rho, reference * factor * factor))}
                fill="none"
                stroke={DATA_COLORS.primary}
                strokeOpacity={0.35}
                strokeWidth={1}
              />
            ))}
            {touching > 1e-6 && <polyline points={polyline(plane, lossEllipse(target, rho, touching))} fill="none" stroke={DATA_COLORS.primary} strokeWidth={2} />}
            {path && <polyline points={polyline(plane, path)} fill="none" stroke={DATA_COLORS.muted} strokeWidth={1.5} strokeDasharray="5 4" />}
            {extraCurves.map((curve, k) => (
              <polyline key={k} points={polyline(plane, curve.points)} fill="none" stroke={curve.color} strokeWidth={1.5} strokeDasharray={curve.dashed ? '5 4' : undefined} />
            ))}
            <text x={plane.x(plane.xDomain[1]) - 4} y={plane.y(0) - 6} textAnchor="end" fontSize={12} fill={DATA_COLORS.muted}>
              {names[0]}
            </text>
            <text x={plane.x(0) + 6} y={plane.y(plane.yDomain[1]) + 14} fontSize={12} fill={DATA_COLORS.muted}>
              {names[1]}
            </text>
            <circle cx={plane.x(estimate[0])} cy={plane.y(estimate[1])} r={6} fill={DATA_COLORS.secondary} stroke="var(--color-bg)" strokeWidth={1.5} />
          </g>
          {onDrag ? (
            <DraggablePoint
              x={plane.x(target[0])}
              y={plane.y(target[1])}
              color={DATA_COLORS.primary}
              label="Estimación de mínimos cuadrados"
              valueText={`b₁ = ${target[0].toFixed(2)}, b₂ = ${target[1].toFixed(2)}`}
              onDrag={(px, py) => onDrag([plane.x.invert(px), plane.y.invert(py)])}
            />
          ) : (
            <circle cx={plane.x(target[0])} cy={plane.y(target[1])} r={5} fill={DATA_COLORS.primary} aria-hidden="true" />
          )}
        </>
      )}
    </CartesianPlane>
  );
}
