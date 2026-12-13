import { useEffect, useRef } from 'react';
import { useThemeColors } from '../../components/graph/useThemeColors.ts';
import { prepareCanvas } from '../core/canvas.ts';
import { resolveColor } from '../core/colors.ts';
import { useResponsiveSize } from '../core/useResponsiveSize.ts';

interface GridCanvasProps {
  /** Values by row, size x size. */
  values: ArrayLike<number>;
  size: number;
  /** Range mapped from the low color to the high color. */
  domain: [number, number];
  lowColor: string;
  highColor: string;
  label: string;
  /** Row drawn with a marker line, such as the profile shown elsewhere. */
  markedRow?: number | null;
  maxSide?: number;
}

function parseColor(color: string): [number, number, number] {
  const resolved = resolveColor(color);
  const hex = /^#([0-9a-f]{6})$/i.exec(resolved);
  if (hex?.[1]) {
    const n = Number.parseInt(hex[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const rgb = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(resolved);
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
  return [128, 128, 128];
}

/**
 * Square lattice of values painted cell by cell on a canvas, interpolating
 * linearly between two theme colors. Used for random fields and spin systems,
 * where thousands of cells would make an SVG slow.
 */
export function GridCanvas({
  values,
  size,
  domain,
  lowColor,
  highColor,
  label,
  markedRow = null,
  maxSide = 420,
}: GridCanvasProps) {
  const [containerRef, box] = useResponsiveSize<HTMLDivElement>();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const theme = useThemeColors();
  const side = Math.max(120, Math.min(maxSide, box.width));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || box.width === 0) return;
    const context = prepareCanvas(canvas, side, side);
    if (!context) return;
    const low = parseColor(lowColor);
    const high = parseColor(highColor);
    const cell = side / size;
    const [lo, hi] = domain;
    for (let row = 0; row < size; row += 1)
      for (let column = 0; column < size; column += 1) {
        const value = values[row * size + column] ?? 0;
        const u = Math.max(0, Math.min(1, (value - lo) / (hi - lo || 1)));
        const r = Math.round(low[0] + (high[0] - low[0]) * u);
        const g = Math.round(low[1] + (high[1] - low[1]) * u);
        const b = Math.round(low[2] + (high[2] - low[2]) * u);
        context.fillStyle = `rgb(${r}, ${g}, ${b})`;
        context.fillRect(column * cell, row * cell, cell + 0.5, cell + 0.5);
      }
    if (markedRow !== null) {
      context.strokeStyle = resolveColor('var(--color-text)');
      context.lineWidth = 2;
      context.setLineDash([5, 4]);
      context.beginPath();
      context.moveTo(0, (markedRow + 0.5) * cell);
      context.lineTo(side, (markedRow + 0.5) * cell);
      context.stroke();
      context.setLineDash([]);
    }
  }, [values, size, domain, lowColor, highColor, side, markedRow, box.width, theme]);

  return (
    <div ref={containerRef} style={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
      <canvas ref={canvasRef} data-viz="" role="img" aria-label={label} />
    </div>
  );
}
