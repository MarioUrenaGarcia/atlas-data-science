import { scaleLinear } from 'd3-scale';
import type { ReactNode } from 'react';
import { DATA_COLORS } from '../core/colors.ts';
import { Axis } from '../core/svg/Axis.tsx';
import type { ChartBox } from '../core/svg/chartBox.ts';
import { ChartSvg } from '../core/svg/ChartSvg.tsx';

interface CorrelogramProps {
  /** Sample values by lag, starting at lag 1; NaN entries are not drawn yet. */
  values: readonly number[];
  /** Theoretical values by lag, starting at lag 1, drawn as dots. */
  theory?: readonly number[];
  /** Half width of the significance band, usually 1.96 / sqrt(n). */
  band?: number;
  label: string;
  yLabel?: string;
  xLabel?: string;
  /** Lag drawn in the highlight color. */
  highlight?: number;
  /** Lags whose bars are drawn in the secondary color, for seasonal lags. */
  marked?: readonly number[];
  color?: string;
  aspect?: number;
  minHeight?: number;
  maxHeight?: number;
  /** Vertical range; defaults to [-1, 1]. */
  domain?: [number, number];
  children?: (scales: {
    x: (lag: number) => number;
    y: (value: number) => number;
    box: ChartBox;
  }) => ReactNode;
}

const BAR_SHARE = 0.55;
const DOT_RADIUS = 3.5;

/**
 * Autocorrelation bars by lag with the band inside which a white noise series
 * keeps about 95 % of its sample autocorrelations.
 */
export function Correlogram({
  values,
  theory,
  band,
  label,
  yLabel = 'autocorrelación',
  xLabel = 'rezago h',
  highlight,
  marked = [],
  color = DATA_COLORS.primary,
  aspect = 0.42,
  minHeight = 190,
  maxHeight = 300,
  domain = [-1, 1],
  children,
}: CorrelogramProps) {
  const lags = Math.max(values.length, theory?.length ?? 0);
  return (
    <ChartSvg
      label={label}
      aspect={aspect}
      minHeight={minHeight}
      maxHeight={maxHeight}
      margins={{ left: 58, bottom: 46 }}
    >
      {(box) => {
        const { left, top, width, height } = box.inner;
        const x = scaleLinear()
          .domain([0.5, lags + 0.5])
          .range([left, left + width]);
        const y = scaleLinear()
          .domain(domain)
          .range([top + height, top]);
        const barWidth = Math.max(1.5, (width / Math.max(1, lags)) * BAR_SHARE);
        return (
          <>
            <Axis
              scale={y}
              orientation="left"
              position={left}
              gridLength={width}
              ticks={5}
              label={yLabel}
            />
            <Axis
              scale={x}
              orientation="bottom"
              position={top + height}
              ticks={Math.min(lags, 8)}
              format={(v) => (Number.isInteger(v) ? String(v) : '')}
              label={xLabel}
            />
            {band !== undefined && (
              <rect
                x={left}
                width={width}
                y={y(Math.min(band, domain[1]))}
                height={Math.max(0, y(Math.max(-band, domain[0])) - y(Math.min(band, domain[1])))}
                fill={DATA_COLORS.secondary}
                fillOpacity={0.14}
                aria-hidden="true"
              />
            )}
            <line
              x1={left}
              x2={left + width}
              y1={y(0)}
              y2={y(0)}
              stroke={DATA_COLORS.muted}
              aria-hidden="true"
            />
            <g aria-hidden="true">
              {values.map((value, index) => {
                const lag = index + 1;
                if (!Number.isFinite(value)) return null;
                const clamped = Math.min(domain[1], Math.max(domain[0], value));
                const fill =
                  lag === highlight
                    ? DATA_COLORS.highlight
                    : marked.includes(lag)
                      ? DATA_COLORS.secondary
                      : color;
                return (
                  <rect
                    key={lag}
                    x={x(lag) - barWidth / 2}
                    width={barWidth}
                    y={Math.min(y(0), y(clamped))}
                    height={Math.abs(y(clamped) - y(0))}
                    fill={fill}
                  />
                );
              })}
              {theory?.map((value, index) =>
                Number.isFinite(value) ? (
                  <circle
                    key={`t${index}`}
                    cx={x(index + 1)}
                    cy={y(Math.min(domain[1], Math.max(domain[0], value)))}
                    r={DOT_RADIUS}
                    fill={DATA_COLORS.tertiary}
                    stroke="var(--color-surface)"
                    strokeWidth={1}
                  />
                ) : null,
              )}
            </g>
            {children?.({ x, y, box })}
          </>
        );
      }}
    </ChartSvg>
  );
}
