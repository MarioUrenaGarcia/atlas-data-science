import type { CSSProperties } from 'react';
import { fitLines } from './textFit.ts';

const LINE_HEIGHT = 1.15;

interface FitTextProps {
  x: number;
  y: number;
  text: string;
  /** Width available for every line, in pixels. */
  maxWidth: number;
  fontSize: number;
  /** Smallest font size tried before the text is wrapped. */
  minFontSize?: number;
  maxLines?: number;
  textAnchor?: 'start' | 'middle' | 'end';
  /** Vertical position of y relative to the block of lines. */
  verticalAlign?: 'top' | 'middle' | 'bottom';
  className?: string;
  fill?: string;
  style?: CSSProperties;
  /** Rotation in degrees around (x, y), for example -90 for a vertical axis title. */
  rotate?: number;
}

/**
 * SVG text that shrinks and then wraps to stay inside a given width, so labels
 * of narrow charts never overlap their neighbors or leave the drawing.
 */
export function FitText({
  x,
  y,
  text,
  maxWidth,
  fontSize,
  minFontSize = Math.max(8, fontSize - 2),
  maxLines = 2,
  textAnchor = 'middle',
  verticalAlign = 'middle',
  className,
  fill,
  style,
  rotate,
}: FitTextProps) {
  const { lines, size } = fitLines(text, Math.max(1, maxWidth), fontSize, minFontSize, maxLines);
  const step = size * LINE_HEIGHT;
  const block = step * (lines.length - 1);
  const firstY =
    verticalAlign === 'top' ? y : verticalAlign === 'bottom' ? y - block : y - block / 2;
  return (
    <text
      x={x}
      y={firstY}
      textAnchor={textAnchor}
      dominantBaseline="middle"
      {...(rotate ? { transform: `rotate(${rotate} ${x} ${y})` } : {})}
      {...(className ? { className } : {})}
      {...(fill ? { fill } : {})}
      // Inline style wins over the font size of the class, which would undo the fit.
      style={{ ...style, fontSize: size }}
    >
      {lines.map((line, i) => (
        <tspan key={i} x={x} dy={i === 0 ? 0 : step}>
          {line}
        </tspan>
      ))}
    </text>
  );
}
