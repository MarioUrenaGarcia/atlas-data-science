import { scaleLinear } from 'd3-scale';
import type { ReactNode } from 'react';
import { DATA_COLORS } from '../core/colors.ts';
import { Axis } from '../core/svg/Axis.tsx';
import type { ChartBox } from '../core/svg/chartBox.ts';
import { ChartSvg } from '../core/svg/ChartSvg.tsx';

export interface DiscreteBar {
  x: number;
  /** Observed relative frequency or probability. */
  value: number;
  /** Exact probability, drawn as a dot with a short line over the bar. */
  exact?: number;
  color?: string;
}

interface DiscreteBarsProps {
  bars: readonly DiscreteBar[];
  domain: [number, number];
  label: string;
  xLabel: string;
  yLabel?: string;
  /** Width of each bar in data units; 1 for consecutive integers, 2 for a walk's lattice. */
  barWidth?: number;
  color?: string;
  exactColor?: string;
  aspect?: number;
  minTop?: number;
  maxHeight?: number;
  yTickFormat?: (value: number) => string;
  children?: (scales: {
    x: (v: number) => number;
    y: (v: number) => number;
    box: ChartBox;
  }) => ReactNode;
}

/**
 * Bars for a distribution on integers with the exact probabilities marked
 * on top, so a simulated frequency can be compared with the theory.
 */
export function DiscreteBars({
  bars,
  domain,
  label,
  xLabel,
  yLabel,
  barWidth = 1,
  color = DATA_COLORS.secondary,
  exactColor = DATA_COLORS.primary,
  aspect = 0.42,
  minTop = 0.05,
  maxHeight = 320,
  yTickFormat,
  children,
}: DiscreteBarsProps) {
  const top = Math.max(minTop, ...bars.map((bar) => Math.max(bar.value, bar.exact ?? 0))) * 1.1;
  return (
    <ChartSvg
      label={label}
      aspect={aspect}
      minHeight={200}
      maxHeight={maxHeight}
      margins={{ left: yLabel ? 62 : 52 }}
    >
      {(box) => {
        const x = scaleLinear()
          .domain([domain[0] - barWidth / 2, domain[1] + barWidth / 2])
          .range([box.inner.left, box.inner.left + box.inner.width]);
        const y = scaleLinear()
          .domain([0, top])
          .nice()
          .range([box.inner.top + box.inner.height, box.inner.top]);
        const pixelWidth = Math.max(1, x(barWidth) - x(0));
        const gap = pixelWidth > 6 ? 1 : 0;
        const markerHalf = Math.max(2, pixelWidth * 0.4);
        return (
          <>
            <Axis
              scale={y}
              orientation="left"
              position={box.inner.left}
              gridLength={box.inner.width}
              ticks={4}
              label={yLabel}
              format={yTickFormat}
            />
            <Axis
              scale={x}
              orientation="bottom"
              position={box.inner.top + box.inner.height}
              ticks={Math.max(3, Math.min(10, Math.round(box.inner.width / 60)))}
              label={xLabel}
            />
            <g aria-hidden="true">
              {bars.map((bar) => (
                <rect
                  key={`b${bar.x}`}
                  x={x(bar.x - barWidth / 2) + gap / 2}
                  y={y(bar.value)}
                  width={Math.max(0.5, pixelWidth - gap)}
                  height={Math.max(0, y(0) - y(bar.value))}
                  fill={bar.color ?? color}
                  fillOpacity={0.7}
                />
              ))}
              {bars.map((bar) =>
                bar.exact === undefined ? null : (
                  <g key={`e${bar.x}`}>
                    <line
                      x1={x(bar.x) - markerHalf}
                      x2={x(bar.x) + markerHalf}
                      y1={y(bar.exact)}
                      y2={y(bar.exact)}
                      stroke={exactColor}
                      strokeWidth={2}
                    />
                    {pixelWidth > 5 && (
                      <circle cx={x(bar.x)} cy={y(bar.exact)} r={2.5} fill={exactColor} />
                    )}
                  </g>
                ),
              )}
            </g>
            {children?.({ x, y, box })}
          </>
        );
      }}
    </ChartSvg>
  );
}
