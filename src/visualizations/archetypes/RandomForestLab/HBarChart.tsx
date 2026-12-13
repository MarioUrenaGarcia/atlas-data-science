import { scaleLinear } from 'd3-scale';
import { DATA_COLORS } from '../../core/colors.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';

export interface HBar {
  name: string;
  /** Null draws an empty row: the value is not known yet. */
  value: number | null;
  highlighted?: boolean;
}

interface HBarChartProps {
  label: string;
  bars: readonly HBar[];
  max: number;
  color: string;
  format: (value: number) => string;
}

const ROW = 30;
const NAME_WIDTH = 64;
const VALUE_WIDTH = 56;

/** One horizontal bar per variable with its value written at the end. */
export function HBarChart({ label, bars, max, color, format }: HBarChartProps) {
  const height = bars.length * ROW + 16;
  return (
    <ChartSvg
      label={label}
      aspect={height / 320}
      minHeight={height}
      maxHeight={height}
      margins={{ left: NAME_WIDTH, right: VALUE_WIDTH, top: 8, bottom: 8 }}
    >
      {(box) => {
        const x = scaleLinear()
          .domain([0, Math.max(max, 1e-9)])
          .range([box.inner.left, box.inner.left + box.inner.width]);
        return (
          <g aria-hidden="true">
            <line
              x1={box.inner.left}
              x2={box.inner.left}
              y1={box.inner.top}
              y2={box.inner.top + bars.length * ROW}
              stroke="var(--color-border-strong)"
            />
            {bars.map((bar, i) => {
              const y = box.inner.top + i * ROW;
              const value = bar.value ?? 0;
              const end = x(Math.max(0, value));
              return (
                <g key={bar.name}>
                  <text
                    x={box.inner.left - 8}
                    y={y + ROW / 2 + 4}
                    textAnchor="end"
                    fontSize={12}
                    fill={DATA_COLORS.text}
                    fontWeight={bar.highlighted ? 700 : 400}
                  >
                    {bar.name}
                  </text>
                  {bar.value !== null && (
                    <rect
                      x={box.inner.left}
                      y={y + 5}
                      width={Math.max(0, end - box.inner.left)}
                      height={ROW - 10}
                      rx={3}
                      fill={color}
                      stroke={bar.highlighted ? DATA_COLORS.highlight : 'none'}
                      strokeWidth={3}
                    />
                  )}
                  <text
                    x={(bar.value !== null ? end : box.inner.left) + 6}
                    y={y + ROW / 2 + 4}
                    fontSize={12}
                    fill={DATA_COLORS.text}
                  >
                    {bar.value === null ? 'por medir' : format(value)}
                  </text>
                </g>
              );
            })}
          </g>
        );
      }}
    </ChartSvg>
  );
}
