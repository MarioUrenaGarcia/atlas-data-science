import svgStyles from '../core/svg/svg.module.css';

/** Approximate advance of a 12 px semibold character of the axis title. */
const CHAR_WIDTH = 6.8;
/** Vertical distance between the lines of a wrapped title. */
export const AXIS_TITLE_LINE = 14;
/** Distance from the axis line to the first line of the title, below the tick labels. */
const FIRST_LINE = 32;

/**
 * Splits a title into lines that fit the given width, breaking between words.
 * Long process descriptions ("normal dividida entre la raíz de una
 * chi-cuadrada...") would otherwise run past the edges of a phone-sized chart.
 */
export function wrapTitle(text: string, width: number): string[] {
  const perLine = Math.max(8, Math.floor(width / CHAR_WIDTH));
  const lines: string[] = [];
  let current = '';
  for (const word of text.split(' ')) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= perLine || !current) current = candidate;
    else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/** Extra bottom margin needed by a title of `lines` lines beyond the first. */
export function titleExtra(lines: readonly string[]): number {
  return Math.max(0, lines.length - 1) * AXIS_TITLE_LINE;
}

interface AxisTitleProps {
  /** Center of the title. */
  x: number;
  /** Position of the horizontal axis line. */
  baseline: number;
  lines: readonly string[];
}

/** Horizontal axis title, one centered line per entry. */
export function AxisTitle({ x, baseline, lines }: AxisTitleProps) {
  return (
    <text
      x={x}
      y={baseline + FIRST_LINE}
      textAnchor="middle"
      className={svgStyles.axisLabel}
      aria-hidden="true"
    >
      {lines.map((line, index) => (
        <tspan key={index} x={x} dy={index === 0 ? 0 : AXIS_TITLE_LINE}>
          {line}
        </tspan>
      ))}
    </text>
  );
}
