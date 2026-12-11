import { scaleLinear } from 'd3-scale';
import { DATA_COLORS } from '../../core/colors.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { Bars } from '../../core/svg/Bars.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';

interface CountChartProps {
  /** Simulated fraction of time with n customers, n = 0, 1, ... */
  simulated: readonly number[];
  /** Exact probabilities on the same counts, or null when no formula applies. */
  theory: readonly number[] | null;
  label: string;
  xLabel?: string;
  /** Marks a count with a vertical line, such as the number of servers. */
  marker?: { at: number; label: string } | null;
}

/** Bars for the simulated distribution of a count and dots for the exact one. */
export function CountChart({
  simulated,
  theory,
  label,
  xLabel = 'clientes en el sistema',
  marker = null,
}: CountChartProps) {
  const last = simulated.length - 1;
  const top = Math.max(0.05, ...simulated, ...(theory ?? [])) * 1.1;
  return (
    <ChartSvg label={label} aspect={0.5} minHeight={200} maxHeight={300}>
      {(box) => {
        const x = scaleLinear()
          .domain([-0.5, last + 0.5])
          .range([box.inner.left, box.inner.left + box.inner.width]);
        const y = scaleLinear()
          .domain([0, top])
          .nice()
          .range([box.inner.top + box.inner.height, box.inner.top]);
        const step = Math.max(1, Math.ceil(last / 10));
        const ticks = Array.from({ length: Math.floor(last / step) + 1 }, (_, i) => i * step);
        return (
          <>
            <Axis
              scale={y}
              orientation="left"
              position={box.inner.left}
              gridLength={box.inner.width}
              ticks={4}
              label="proporción"
            />
            <Axis
              scale={x}
              orientation="bottom"
              position={box.inner.top + box.inner.height}
              tickValues={ticks}
              format={(v) => String(v)}
              label={xLabel}
            />
            <Bars
              bars={simulated.map((value, n) => ({ x0: n - 0.4, x1: n + 0.4, value }))}
              xScale={x}
              yScale={y}
              color={DATA_COLORS.primary}
              opacity={0.7}
              animate={false}
            />
            {theory && (
              <g aria-hidden="true">
                {theory.map((value, n) =>
                  n <= last ? (
                    <circle
                      key={n}
                      cx={x(n)}
                      cy={y(value)}
                      r={3.5}
                      fill={DATA_COLORS.highlight}
                      stroke={DATA_COLORS.text}
                      strokeWidth={0.8}
                    />
                  ) : null,
                )}
              </g>
            )}
            {marker && marker.at <= last && (
              <g aria-hidden="true">
                <line
                  x1={x(marker.at - 0.5)}
                  x2={x(marker.at - 0.5)}
                  y1={box.inner.top}
                  y2={box.inner.top + box.inner.height}
                  stroke={DATA_COLORS.muted}
                  strokeDasharray="4 3"
                />
                <text
                  x={x(marker.at - 0.5) + 4}
                  y={box.inner.top + 12}
                  fontSize={11}
                  fill={DATA_COLORS.muted}
                >
                  {marker.label}
                </text>
              </g>
            )}
          </>
        );
      }}
    </ChartSvg>
  );
}
