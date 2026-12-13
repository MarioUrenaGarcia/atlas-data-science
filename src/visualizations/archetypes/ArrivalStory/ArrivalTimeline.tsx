import { scaleLinear } from 'd3-scale';
import { formatNumber } from '../../../lib/format/number.ts';
import { useResponsiveSize } from '../../core/useResponsiveSize.ts';

// Rows from the top: label of the latest wait, brackets, axis, tick numbers, "ahora", axis name.
const HEIGHT = 126;
const AXIS_Y = 70;
const MARGIN_LEFT = 16;
const MARGIN_RIGHT = 24;
const BRACKET_Y = 46;
const NOW_LABEL_Y = 106;
/** Gaps labeled with their length; older ones keep only the bracket. */
const LABELED_GAPS = 3;
/** Narrowest bracket that still holds the label of an older wait. */
const MIN_LABELED_WIDTH = 34;
const LATEST_LABEL_Y = 22;
const TICKS = 6;

interface ArrivalTimelineProps {
  times: readonly number[];
  arrived: number;
  now: number;
  /** Width of the visible stretch of time, in time units. */
  span: number;
  unit: string;
  label: string;
}

/**
 * Time axis with one mark per arrival and brackets for the waits between
 * them. It scrolls with the clock so the latest arrivals stay in view.
 */
export function ArrivalTimeline({ times, arrived, now, span, unit, label }: ArrivalTimelineProps) {
  const [ref, size] = useResponsiveSize<HTMLDivElement>();
  const width = Math.max(0, size.width);
  const end = Math.max(span, now);
  const start = end - span;
  const x = scaleLinear(
    [start, end],
    [MARGIN_LEFT, Math.max(MARGIN_LEFT + 1, width - MARGIN_RIGHT)],
  );
  const visible: number[] = [];
  for (let index = arrived - 1; index >= 0; index -= 1) {
    if ((times[index] ?? 0) < start) break;
    visible.push(index);
  }
  return (
    <div ref={ref}>
      {width > 0 && (
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          aria-label={label}
          style={{ display: 'block' }}
        >
          <line
            x1={MARGIN_LEFT}
            x2={width - MARGIN_RIGHT}
            y1={AXIS_Y}
            y2={AXIS_Y}
            stroke="var(--data-axis)"
          />
          {x.ticks(TICKS).map((tick) => (
            <g key={tick} transform={`translate(${x(tick)} ${AXIS_Y})`}>
              <line y2={5} stroke="var(--data-axis)" />
              <text y={18} textAnchor="middle" fontSize={11} fill="var(--color-text-muted)">
                {formatNumber(tick, 1)}
              </text>
            </g>
          ))}
          <text
            x={MARGIN_LEFT}
            y={HEIGHT - 4}
            textAnchor="start"
            fontSize={11}
            fontWeight={600}
            fill="var(--color-text)"
          >
            {`tiempo (${unit})`}
          </text>
          {visible.map((index, order) => {
            const time = times[index] ?? 0;
            const previous = index === 0 ? 0 : (times[index - 1] ?? 0);
            const left = x(Math.max(start, previous));
            const right = x(time);
            const latest = order === 0;
            return (
              <g key={index}>
                <path
                  d={`M ${left} ${BRACKET_Y + 6} V ${BRACKET_Y} H ${right} V ${BRACKET_Y + 6}`}
                  fill="none"
                  stroke={latest ? 'var(--data-5)' : 'var(--data-grid)'}
                  strokeWidth={latest ? 2 : 1.5}
                />
                {latest ? (
                  // The latest wait is always written, on its own row and with the index of the
                  // header, even when the bracket is too narrow to hold it.
                  <text
                    x={right}
                    y={LATEST_LABEL_Y}
                    textAnchor="end"
                    fontSize={12}
                    fontWeight={600}
                    fill="var(--color-text)"
                  >
                    {`T${index + 1} = ${formatNumber(time - previous, 2)} ${unit}`}
                  </text>
                ) : (
                  order < LABELED_GAPS &&
                  right - left > MIN_LABELED_WIDTH && (
                    <text
                      x={(left + right) / 2}
                      y={BRACKET_Y - 6}
                      textAnchor="middle"
                      fontSize={11}
                      fill="var(--color-text-muted)"
                    >
                      {`T${index + 1} = ${formatNumber(time - previous, 2)}`}
                    </text>
                  )
                )}
                <circle
                  cx={right}
                  cy={AXIS_Y}
                  r={latest ? 7 : 5}
                  fill={latest ? 'var(--data-5)' : 'var(--data-1)'}
                />
              </g>
            );
          })}
          <line
            x1={x(now)}
            x2={x(now)}
            y1={BRACKET_Y - 4}
            y2={NOW_LABEL_Y - 12}
            stroke="var(--color-text)"
            strokeDasharray="3 3"
          />
          <text
            x={x(now) - 3}
            y={NOW_LABEL_Y}
            textAnchor="end"
            fontSize={11}
            fill="var(--color-text-muted)"
          >
            ahora
          </text>
        </svg>
      )}
    </div>
  );
}
