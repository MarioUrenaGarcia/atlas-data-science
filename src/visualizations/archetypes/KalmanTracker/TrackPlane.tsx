import { scaleLinear } from 'd3-scale';
import type { Matrix } from '../../../lib/linalg/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { ellipse } from './kalmanGeometry.ts';

export interface PlaneEllipse {
  center: readonly number[];
  cov: Matrix;
  color: string;
  dashed?: boolean;
}

interface TrackPlaneProps {
  label: string;
  truth: readonly (readonly number[])[];
  measurements: readonly (readonly number[])[];
  estimates: readonly (readonly number[])[];
  ellipses?: readonly PlaneEllipse[];
  /** Extra points drawn as small dots (sigma points, samples). */
  dots?: readonly (readonly number[])[];
  dotColor?: string;
  /** Fixed sensor position drawn as a square. */
  sensor?: readonly number[];
  domain?: { x: [number, number]; y: [number, number] };
  xLabel?: string;
  yLabel?: string;
}

const CROSS = 4;

/**
 * Plane with equal scales on both axes: the true path (line), the
 * measurements (crosses), the estimated path and uncertainty ellipses.
 */
export function TrackPlane({
  label,
  truth,
  measurements,
  estimates,
  ellipses = [],
  dots = [],
  dotColor = DATA_COLORS.muted,
  sensor,
  domain,
  xLabel = 'posición x (m)',
  yLabel = 'posición y (m)',
}: TrackPlaneProps) {
  const pts = [...truth, ...measurements, ...estimates, ...dots].filter(
    (p) => Number.isFinite(p[0]) && Number.isFinite(p[1]),
  );
  const xs = pts.map((p) => p[0] ?? 0);
  const ys = pts.map((p) => p[1] ?? 0);
  const dom = domain ?? {
    x: [Math.min(0, ...xs) - 2, Math.max(1, ...xs) + 2] as [number, number],
    y: [Math.min(0, ...ys) - 2, Math.max(1, ...ys) + 2] as [number, number],
  };
  return (
    <ChartSvg
      label={label}
      aspect={0.65}
      minHeight={260}
      maxHeight={460}
      margins={{ left: 56, bottom: 46 }}
    >
      {(box) => {
        const { left, top, width, height } = box.inner;
        const spanX = dom.x[1] - dom.x[0];
        const spanY = dom.y[1] - dom.y[0];
        const unit = Math.min(width / spanX, height / spanY);
        const w = spanX * unit;
        const h = spanY * unit;
        const x0 = left + (width - w) / 2;
        const x = scaleLinear()
          .domain(dom.x)
          .range([x0, x0 + w]);
        const y = scaleLinear()
          .domain(dom.y)
          .range([top + h, top]);
        const path = (list: readonly (readonly number[])[]) =>
          list
            .filter((p) => Number.isFinite(p[0]))
            .map((p, i) => `${i === 0 ? 'M' : 'L'}${x(p[0] ?? 0)},${y(p[1] ?? 0)}`)
            .join(' ');
        return (
          <>
            <Axis
              scale={y}
              orientation="left"
              position={x0}
              gridLength={w}
              ticks={5}
              label={yLabel}
            />
            <Axis scale={x} orientation="bottom" position={top + h} ticks={6} label={xLabel} />
            {dots.map((p, i) => (
              <circle
                key={`d${i}`}
                cx={x(p[0] ?? 0)}
                cy={y(p[1] ?? 0)}
                r={1.6}
                fill={dotColor}
                opacity={0.35}
              />
            ))}
            <path d={path(truth)} fill="none" stroke={DATA_COLORS.text} strokeWidth={1.6} />
            {measurements.map((p, i) =>
              Number.isFinite(p[0]) ? (
                <circle
                  key={`m${i}`}
                  cx={x(p[0] ?? 0)}
                  cy={y(p[1] ?? 0)}
                  r={CROSS}
                  fill="none"
                  stroke={DATA_COLORS.secondary}
                  strokeWidth={1.5}
                />
              ) : null,
            )}
            <path d={path(estimates)} fill="none" stroke={DATA_COLORS.primary} strokeWidth={2.2} />
            {ellipses.map((e, i) => {
              const el = ellipse(e.cov);
              return (
                <ellipse
                  key={`e${i}`}
                  cx={x(e.center[0] ?? 0)}
                  cy={y(e.center[1] ?? 0)}
                  rx={Math.max(0.5, el.rx * unit)}
                  ry={Math.max(0.5, el.ry * unit)}
                  transform={`rotate(${(-el.angle * 180) / Math.PI} ${x(e.center[0] ?? 0)} ${y(e.center[1] ?? 0)})`}
                  fill={e.color}
                  fillOpacity={0.12}
                  stroke={e.color}
                  strokeWidth={2}
                  strokeDasharray={e.dashed ? '5 3' : undefined}
                />
              );
            })}
            {sensor && (
              <rect
                x={x(sensor[0] ?? 0) - 6}
                y={y(sensor[1] ?? 0) - 6}
                width={12}
                height={12}
                fill={DATA_COLORS.tertiary}
              />
            )}
          </>
        );
      }}
    </ChartSvg>
  );
}
