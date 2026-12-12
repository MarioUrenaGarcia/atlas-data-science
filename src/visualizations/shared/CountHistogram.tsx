import { scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { DATA_COLORS } from '../core/colors.ts';
import { Axis } from '../core/svg/Axis.tsx';
import { Bars, type Bar } from '../core/svg/Bars.tsx';
import { ChartSvg } from '../core/svg/ChartSvg.tsx';

interface CountHistogramProps {
  /** Observed nonnegative integer outcomes. */
  values: readonly number[];
  /** Exact probability of each count, drawn as dots joined by thin stems. */
  pmf?: ((k: number) => number) | null;
  /** Largest count shown on the axis. */
  kMax: number;
  label: string;
  axisLabel: string;
  /** Count marked with a vertical line, such as the current value. */
  marker?: number | null;
  aspect?: number;
}

/**
 * Relative frequencies of integer outcomes as bars, with the exact
 * probabilities of a model as dots, so the reader sees the histogram of
 * simulated counts approach the theoretical mass function.
 */
export function CountHistogram({
  values,
  pmf = null,
  kMax,
  label,
  axisLabel,
  marker = null,
  aspect = 0.55,
}: CountHistogramProps) {
  const frequencies = useMemo(() => {
    const counts = new Array<number>(kMax + 1).fill(0);
    for (const value of values) {
      const k = Math.min(kMax, Math.max(0, Math.round(value)));
      counts[k] = (counts[k] ?? 0) + 1;
    }
    return counts.map((count) => (values.length > 0 ? count / values.length : 0));
  }, [values, kMax]);
  const exact = useMemo(
    () => (pmf ? Array.from({ length: kMax + 1 }, (_, k) => pmf(k)) : []),
    [pmf, kMax],
  );
  const bars = useMemo<Bar[]>(
    () => frequencies.map((value, k) => ({ x0: k - 0.45, x1: k + 0.45, value })),
    [frequencies],
  );
  const top = Math.max(0.05, ...frequencies, ...exact) * 1.12;
  return (
    <ChartSvg label={label} aspect={aspect} minHeight={200} maxHeight={320}>
      {(box) => {
        const x = scaleLinear()
          .domain([-0.6, kMax + 0.6])
          .range([box.inner.left, box.inner.left + box.inner.width]);
        const y = scaleLinear()
          .domain([0, top])
          .nice()
          .range([box.inner.top + box.inner.height, box.inner.top]);
        const step = Math.max(1, Math.ceil(kMax / Math.max(3, box.inner.width / 34)));
        const ticks = Array.from({ length: Math.floor(kMax / step) + 1 }, (_, i) => i * step);
        return (
          <>
            <Axis
              scale={y}
              orientation="left"
              position={box.inner.left}
              gridLength={box.inner.width}
              ticks={4}
            />
            <Axis
              scale={x}
              orientation="bottom"
              position={box.inner.top + box.inner.height}
              tickValues={ticks}
              format={(v) => String(v)}
              label={axisLabel}
            />
            <Bars
              bars={bars}
              xScale={x}
              yScale={y}
              color={DATA_COLORS.secondary}
              opacity={0.6}
              gap={0}
              animate={false}
            />
            {exact.length > 0 && (
              <g aria-hidden="true">
                {exact.map((p, k) => (
                  <g key={k}>
                    <line
                      x1={x(k)}
                      x2={x(k)}
                      y1={y(0)}
                      y2={y(p)}
                      stroke={DATA_COLORS.tertiary}
                      strokeWidth={1}
                    />
                    <circle cx={x(k)} cy={y(p)} r={3} fill={DATA_COLORS.tertiary} />
                  </g>
                ))}
              </g>
            )}
            {marker !== null && marker <= kMax && (
              <line
                aria-hidden="true"
                x1={x(marker)}
                x2={x(marker)}
                y1={box.inner.top}
                y2={box.inner.top + box.inner.height}
                stroke={DATA_COLORS.highlight}
                strokeWidth={2}
                strokeDasharray="4 3"
              />
            )}
          </>
        );
      }}
    </ChartSvg>
  );
}
