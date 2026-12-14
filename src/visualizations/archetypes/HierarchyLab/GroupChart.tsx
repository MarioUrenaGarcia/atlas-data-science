import { scaleLinear } from 'd3-scale';
import { DATA_COLORS } from '../../core/colors.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import svgStyles from '../../core/svg/svg.module.css';

export interface GroupRow {
  name: string;
  /** Raw estimate and its standard error. */
  y: number;
  s: number;
  /** Estimates to draw on the row, such as partial pooling, with their colors. */
  marks: { value: number; color: string; label: string }[];
}

interface GroupChartProps {
  label: string;
  rows: readonly GroupRow[];
  range: [number, number];
  xLabel: string;
  /** Vertical reference lines, such as the pooled mean. */
  references?: readonly { value: number; color: string; label: string }[];
}

const ROW_HEIGHT = 30;
const NAME_WIDTH = 92;
const MARGIN_TOP = 18;
const MARGIN_BOTTOM = 46;

/**
 * One row per group: the raw estimate with a band of two standard errors,
 * and markers for other estimates of the same group connected to it by a
 * line, so the movement toward the common mean is visible.
 */
export function GroupChart({ label, rows, range, xLabel, references = [] }: GroupChartProps) {
  const height = MARGIN_TOP + MARGIN_BOTTOM + rows.length * ROW_HEIGHT;
  return (
    <ChartSvg
      label={label}
      aspect={height / 640}
      minHeight={height}
      maxHeight={height}
      margins={{ left: NAME_WIDTH, top: MARGIN_TOP, bottom: MARGIN_BOTTOM }}
    >
      {(box) => {
        const x = scaleLinear()
          .domain(range)
          .range([box.inner.left, box.inner.left + box.inner.width]);
        const rowY = (i: number) =>
          box.inner.top + (i + 0.5) * (box.inner.height / Math.max(1, rows.length));
        return (
          <>
            <Axis
              scale={x}
              orientation="bottom"
              position={box.inner.top + box.inner.height}
              gridLength={box.inner.height}
              ticks={7}
              label={xLabel}
            />
            <g aria-hidden="true">
              {references.map((r) => (
                <g key={r.label}>
                  <line
                    x1={x(r.value)}
                    x2={x(r.value)}
                    y1={box.inner.top - 6}
                    y2={box.inner.top + box.inner.height}
                    stroke={r.color}
                    strokeWidth={2}
                    strokeDasharray="5 4"
                  />
                </g>
              ))}
              {rows.map((row, i) => {
                const yy = rowY(i);
                return (
                  <g key={row.name}>
                    <text
                      x={box.inner.left - 8}
                      y={yy + 4}
                      textAnchor="end"
                      className={svgStyles.label}
                      fill={DATA_COLORS.text}
                    >
                      {row.name}
                    </text>
                    <line
                      x1={x(Math.max(range[0], row.y - 2 * row.s))}
                      x2={x(Math.min(range[1], row.y + 2 * row.s))}
                      y1={yy}
                      y2={yy}
                      stroke={DATA_COLORS.neutral}
                      strokeWidth={6}
                      strokeLinecap="round"
                      opacity={0.35}
                    />
                    <circle
                      cx={x(row.y)}
                      cy={yy}
                      r={5}
                      fill="none"
                      stroke={DATA_COLORS.text}
                      strokeWidth={2}
                    />
                    {row.marks.map((mark) => (
                      <g key={mark.label}>
                        <line
                          x1={x(row.y)}
                          x2={x(mark.value)}
                          y1={yy}
                          y2={yy}
                          stroke={mark.color}
                          strokeWidth={2}
                        />
                        <circle cx={x(mark.value)} cy={yy} r={5.5} fill={mark.color} />
                      </g>
                    ))}
                  </g>
                );
              })}
            </g>
          </>
        );
      }}
    </ChartSvg>
  );
}
