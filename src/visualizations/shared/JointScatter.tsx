import { scaleLinear } from 'd3-scale';
import { DATA_COLORS } from '../core/colors.ts';
import { Axis } from '../core/svg/Axis.tsx';
import { ChartSvg } from '../core/svg/ChartSvg.tsx';

/** Bivariate normal reference drawn as the ellipse that holds about 86 % of its mass. */
export interface ReferenceEllipse {
  sdX: number;
  sdY: number;
  correlation: number;
  color: string;
}

interface JointScatterProps {
  points: readonly (readonly [number, number])[];
  domainX: [number, number];
  domainY: [number, number];
  label: string;
  xLabel: string;
  yLabel: string;
  ellipse?: ReferenceEllipse | null;
  /** Index of a point drawn larger, such as the newest realization. */
  emphasized?: number | null;
  color?: string;
  aspect?: number;
}

const ELLIPSE_POINTS = 120;
/** Radius in standard units of the reference ellipse: two standard deviations. */
const ELLIPSE_RADIUS = 2;

/**
 * Scatter plot of pairs of values of a process, for joint distributions of
 * two coordinates or two increments, with an optional normal reference
 * ellipse built from the exact covariance.
 */
export function JointScatter({
  points,
  domainX,
  domainY,
  label,
  xLabel,
  yLabel,
  ellipse = null,
  emphasized = null,
  color = DATA_COLORS.primary,
  aspect = 0.85,
}: JointScatterProps) {
  return (
    <ChartSvg
      label={label}
      aspect={aspect}
      minHeight={220}
      maxHeight={360}
      margins={{ left: 58, bottom: 44 }}
    >
      {(box) => {
        const side = Math.min(box.inner.width, box.inner.height);
        const left = box.inner.left + (box.inner.width - side) / 2;
        const x = scaleLinear()
          .domain(domainX)
          .range([left, left + side]);
        const y = scaleLinear()
          .domain(domainY)
          .range([box.inner.top + side, box.inner.top]);
        let ellipsePath = '';
        if (ellipse && ellipse.sdX > 0 && ellipse.sdY > 0) {
          const rho = Math.max(-0.999, Math.min(0.999, ellipse.correlation));
          for (let i = 0; i <= ELLIPSE_POINTS; i += 1) {
            const angle = (2 * Math.PI * i) / ELLIPSE_POINTS;
            const u = ELLIPSE_RADIUS * Math.cos(angle);
            const v = ELLIPSE_RADIUS * Math.sin(angle);
            // Cholesky factor of the correlation matrix maps the circle onto the ellipse.
            const px = ellipse.sdX * u;
            const py = ellipse.sdY * (rho * u + Math.sqrt(1 - rho * rho) * v);
            ellipsePath += `${i === 0 ? 'M' : 'L'}${x(px).toFixed(1)},${y(py).toFixed(1)}`;
          }
        }
        const clip = `joint-clip-${Math.round(left)}-${Math.round(side)}`;
        return (
          <>
            <Axis
              scale={y}
              orientation="left"
              position={left}
              gridLength={side}
              ticks={5}
              label={yLabel}
            />
            <Axis
              scale={x}
              orientation="bottom"
              position={box.inner.top + side}
              gridLength={side}
              ticks={5}
              label={xLabel}
            />
            <defs>
              <clipPath id={clip}>
                <rect x={left} y={box.inner.top} width={side} height={side} />
              </clipPath>
            </defs>
            <g clipPath={`url(#${clip})`} aria-hidden="true">
              {points.map(([px, py], index) => (
                <circle
                  key={index}
                  cx={x(px)}
                  cy={y(py)}
                  r={index === emphasized ? 5 : 2.6}
                  fill={index === emphasized ? DATA_COLORS.highlight : color}
                  opacity={index === emphasized ? 1 : 0.55}
                />
              ))}
              {ellipsePath && (
                <path
                  d={ellipsePath}
                  fill="none"
                  stroke={ellipse?.color}
                  strokeWidth={2}
                  strokeDasharray="6 4"
                />
              )}
            </g>
          </>
        );
      }}
    </ChartSvg>
  );
}
