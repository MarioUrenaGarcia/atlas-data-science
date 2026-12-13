import type { ChartBox } from '../../core/svg/chartBox.ts';

interface YAxisTitleProps {
  box: ChartBox;
  text: string;
}

const FONT_SIZE = 12;
/** Approximate width of one character at the title's font size. */
const CHAR_WIDTH = 6.4;
const LINE_GAP = 13;
const MIN_FONT_SIZE = 9;

/** Splits the text at the space closest to its middle, for a title that does not fit in one line. */
function splitInTwo(text: string): [string, string] {
  const middle = text.length / 2;
  let best = -1;
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] === ' ' && (best < 0 || Math.abs(i - middle) < Math.abs(best - middle))) best = i;
  }
  return best < 0 ? [text, ''] : [text.slice(0, best), text.slice(best + 1)];
}

/**
 * Name of the vertical axis, written along it so the reader knows what the
 * heights measure. When it is longer than the axis it wraps into two
 * lines, so it never runs past the top or the bottom of the chart.
 */
export function YAxisTitle({ box, text }: YAxisTitleProps) {
  const y = box.inner.top + box.inner.height / 2;
  const fits = text.length * CHAR_WIDTH <= box.inner.height;
  const [first, second] = fits ? [text, ''] : splitInTwo(text);
  const x = second ? 11 : 12;
  // If even the longer half does not fit, the font shrinks to the length of the axis.
  const longest = Math.max(first.length, second.length);
  const fontSize = Math.max(MIN_FONT_SIZE, Math.min(FONT_SIZE, (FONT_SIZE * box.inner.height) / (longest * CHAR_WIDTH)));
  return (
    <text aria-hidden="true" x={x} y={y} fontSize={fontSize} textAnchor="middle" transform={`rotate(-90 ${x} ${y})`} fill="var(--color-text-muted)">
      <tspan x={x}>{first}</tspan>
      {second && (
        <tspan x={x} dy={LINE_GAP}>
          {second}
        </tspan>
      )}
    </text>
  );
}
