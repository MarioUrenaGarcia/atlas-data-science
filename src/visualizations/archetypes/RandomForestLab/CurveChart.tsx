import { scaleLinear } from 'd3-scale';
import { DATA_COLORS } from '../../core/colors.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { CurvePath } from '../../core/svg/CurvePath.tsx';

export interface Series {
  key: string;
  points: readonly { x: number; y: number }[];
  color: string;
  dashed?: boolean;
  /** Draws a dot per point instead of a line. */
  dots?: boolean;
}

interface CurveChartProps {
  label: string;
  series: readonly Series[];
  xDomain: readonly [number, number];
  yDomain: readonly [number, number];
  xLabel: string;
  yLabel: string;
  /** Vertical marker at the current step. */
  marker?: number;
  yFormat?: (value: number) => string;
}

/** Curves against the number of trees, with a vertical marker at the current step. */
export function CurveChart({
  label,
  series,
  xDomain,
  yDomain,
  xLabel,
  yLabel,
  marker,
  yFormat,
}: CurveChartProps) {
  return (
    <ChartSvg label={label} aspect={0.38} minHeight={190} maxHeight={280} margins={{ left: 56 }}>
      {(box) => {
        const x = scaleLinear()
          .domain(xDomain)
          .range([box.inner.left, box.inner.left + box.inner.width]);
        const y = scaleLinear()
          .domain(yDomain)
          .range([box.inner.top + box.inner.height, box.inner.top]);
        return (
          <>
            <Axis
              scale={y}
              orientation="left"
              position={box.inner.left}
              gridLength={box.inner.width}
              ticks={4}
              label={yLabel}
              format={yFormat}
            />
            <Axis
              scale={x}
              orientation="bottom"
              position={box.inner.top + box.inner.height}
              ticks={6}
              label={xLabel}
            />
            {marker !== undefined && (
              <line
                x1={x(marker)}
                x2={x(marker)}
                y1={box.inner.top}
                y2={box.inner.top + box.inner.height}
                stroke={DATA_COLORS.highlight}
                strokeWidth={2}
                aria-hidden="true"
              />
            )}
            {series.map((s) =>
              s.dots ? (
                <g key={s.key} aria-hidden="true">
                  {s.points.map((point, i) => (
                    <circle key={i} cx={x(point.x)} cy={y(point.y)} r={3} fill={s.color} />
                  ))}
                </g>
              ) : (
                <CurvePath
                  key={s.key}
                  points={s.points}
                  xScale={x}
                  yScale={y}
                  color={s.color}
                  width={2.2}
                  dashed={s.dashed}
                />
              ),
            )}
          </>
        );
      }}
    </ChartSvg>
  );
}
