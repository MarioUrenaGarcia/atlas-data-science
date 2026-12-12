import { Arrow } from './Arrow.tsx';
import type { PlaneScales } from './CartesianPlane.tsx';
import { textWidth } from './measureText.ts';
import styles from './svg.module.css';

const LABEL_FONT = 12;
const LABEL_WEIGHT = 700;
/** Distance from the tip to the center of the name, in pixels. */
const TIP_GAP = 14;
/** Room kept between the name and the edges of the plane. */
const EDGE_GAP = 4;
/** Names closer than this to an axis line are pushed off it, so they never cover its numbers. */
const AXIS_CLEARANCE = 13;

interface VectorArrowProps {
  plane: PlaneScales;
  /** Tail of the arrow in plane units; the origin by default. */
  from?: readonly [number, number];
  to: readonly [number, number];
  color: string;
  label?: string;
  width?: number;
  dashed?: boolean;
}

/** Vector drawn as an arrow in plane coordinates, with an optional name near its tip. */
export function VectorArrow({
  plane,
  from = [0, 0],
  to,
  color,
  label,
  width = 2.5,
  dashed = false,
}: VectorArrowProps) {
  const [x0, y0] = from;
  const [x1, y1] = to;
  const length = Math.hypot(x1 - x0, y1 - y0);
  // The name sits just beyond the tip, pushed away along the direction of the arrow,
  // then kept inside the plane and off the axis lines.
  const offset = length === 0 ? 0 : TIP_GAP / plane.unit / length;
  const halfWidth = label ? textWidth(label, LABEL_FONT, LABEL_WEIGHT) / 2 : 0;
  const halfHeight = LABEL_FONT / 2;
  const [left, right] = [plane.x(plane.xDomain[0]), plane.x(plane.xDomain[1])];
  const [top, bottom] = [plane.y(plane.yDomain[1]), plane.y(plane.yDomain[0])];
  const clamp = (value: number, low: number, high: number) =>
    low > high ? (low + high) / 2 : Math.min(high, Math.max(low, value));
  let labelX = plane.x(x1 + (x1 - x0) * offset);
  let labelY = plane.y(y1 + (y1 - y0) * offset);
  const axisX = plane.x(0);
  const axisY = plane.y(0);
  if (Math.abs(labelY - axisY) < AXIS_CLEARANCE) {
    labelY = axisY + (y1 >= y0 ? -AXIS_CLEARANCE : AXIS_CLEARANCE);
  }
  if (Math.abs(labelX - axisX) < halfWidth + EDGE_GAP) {
    labelX = axisX + (x1 >= x0 ? 1 : -1) * (halfWidth + EDGE_GAP);
  }
  labelX = clamp(labelX, left + halfWidth + EDGE_GAP, right - halfWidth - EDGE_GAP);
  labelY = clamp(labelY, top + halfHeight + EDGE_GAP, bottom - halfHeight - EDGE_GAP);
  // A halo in the surface color keeps the name readable over grid lines and ticks.
  return (
    <g aria-hidden="true">
      {length > 0 && (
        <Arrow
          x1={plane.x(x0)}
          y1={plane.y(y0)}
          x2={plane.x(x1)}
          y2={plane.y(y1)}
          color={color}
          width={width}
          dashed={dashed}
        />
      )}
      {label && (
        <text
          x={labelX}
          y={labelY}
          dy="0.35em"
          textAnchor="middle"
          className={styles.label}
          style={{
            fill: color,
            fontWeight: LABEL_WEIGHT,
            paintOrder: 'stroke',
            stroke: 'var(--color-surface)',
            strokeWidth: 3,
            strokeLinejoin: 'round',
          }}
        >
          {label}
        </text>
      )}
    </g>
  );
}
