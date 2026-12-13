import { fittedTicks, LABEL_FONT, TICK_FONT, type Scale } from './axisTicks.ts';
import { textWidth, wrapText } from './measureText.ts';
import styles from './svg.module.css';
import { defaultTickFormat } from './tickFormat.ts';

interface AxisProps {
  scale: Scale;
  orientation: 'bottom' | 'left';
  /** Position of the axis line: y for bottom axes, x for left axes. */
  position: number;
  /** Length of the perpendicular grid lines; zero draws no grid. */
  gridLength?: number;
  ticks?: number;
  tickValues?: number[];
  format?: (value: number) => string;
  label?: string;
}

const TICK_SIZE = 5;
const LABEL_WEIGHT = 550;
const LEFT_TITLE_GAP = 6;
/** Left edge of the chart, which a rotated left title may touch but not cross. */
const EDGE = 0;
/** Half the height a rotated title occupies across the axis, with ascenders and descenders. */
const HALF_LINE = 0.66;
const BOTTOM_TITLE_Y = 34;
const WRAPPED_TITLE_Y = 29;
const WRAPPED_LINE_HEIGHT = 12;

export function Axis({
  scale,
  orientation,
  position,
  gridLength = 0,
  ticks = 6,
  tickValues,
  format = defaultTickFormat,
  label,
}: AxisProps) {
  const values = fittedTicks(scale, orientation, format, ticks, tickValues);
  const [d0 = 0, d1 = 1] = scale.domain();
  const r0 = scale(d0);
  const r1 = scale(d1);
  if (orientation === 'bottom') {
    const length = Math.abs(r1 - r0);
    const title = label ? wrapText(label, length, LABEL_FONT, LABEL_WEIGHT) : null;
    const wrapped = (title?.lines.length ?? 0) > 1;
    return (
      <g className={styles.axis} aria-hidden="true">
        {gridLength > 0 &&
          values.map((value) => (
            <line
              key={`g${value}`}
              className={styles.grid}
              x1={scale(value)}
              x2={scale(value)}
              y1={position}
              y2={position - gridLength}
            />
          ))}
        <line className={styles.domain} x1={r0} x2={r1} y1={position} y2={position} />
        {values.map((value) => (
          <g key={value} transform={`translate(${scale(value)},${position})`}>
            <line y2={TICK_SIZE} className={styles.tick} />
            <text y={TICK_SIZE + 12} textAnchor="middle" className={styles.tickLabel}>
              {format(value)}
            </text>
          </g>
        ))}
        {title && (
          <text
            x={(r0 + r1) / 2}
            y={position + (wrapped ? WRAPPED_TITLE_Y : BOTTOM_TITLE_Y)}
            textAnchor="middle"
            className={styles.axisLabel}
            style={wrapped ? { fontSize: TICK_FONT } : undefined}
          >
            {title.truncated && <title>{label}</title>}
            {title.lines.map((line, index) => (
              <tspan key={line} x={(r0 + r1) / 2} dy={index === 0 ? 0 : WRAPPED_LINE_HEIGHT}>
                {line}
              </tspan>
            ))}
          </text>
        )}
      </g>
    );
  }
  const widest = Math.max(0, ...values.map((value) => textWidth(format(value), TICK_FONT)));
  // The rotated title sits just left of the widest tick label; when that would
  // leave the chart, it goes horizontally above the axis instead.
  const titleX = position - TICK_SIZE - 4 - widest - LEFT_TITLE_GAP - LABEL_FONT * HALF_LINE;
  const titleLeftEdge = titleX - LABEL_FONT * HALF_LINE;
  const top = Math.min(r0, r1);
  const above = titleLeftEdge < EDGE;
  return (
    <g className={styles.axis} aria-hidden="true">
      {gridLength > 0 &&
        values.map((value) => (
          <line
            key={`g${value}`}
            className={styles.grid}
            y1={scale(value)}
            y2={scale(value)}
            x1={position}
            x2={position + gridLength}
          />
        ))}
      <line className={styles.domain} y1={r0} y2={r1} x1={position} x2={position} />
      {values.map((value) => (
        <g key={value} transform={`translate(${position},${scale(value)})`}>
          <line x2={-TICK_SIZE} className={styles.tick} />
          <text x={-TICK_SIZE - 4} dy="0.32em" textAnchor="end" className={styles.tickLabel}>
            {format(value)}
          </text>
        </g>
      ))}
      {label &&
        (above ? (
          <text x={2} y={Math.max(LABEL_FONT, top - 6)} className={styles.axisLabel}>
            {label}
          </text>
        ) : (
          <text
            transform={`translate(${titleX},${(r0 + r1) / 2}) rotate(-90)`}
            textAnchor="middle"
            className={styles.axisLabel}
          >
            {label}
          </text>
        ))}
    </g>
  );
}
