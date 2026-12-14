import { scaleLinear, scaleLog } from 'd3-scale';
import { useEffect, useRef } from 'react';
import { useThemeColors } from '../../components/graph/useThemeColors.ts';
import { canvasTheme, drawBottomAxis, drawLeftAxis, prepareCanvas } from '../core/canvas.ts';
import { resolveColor } from '../core/colors.ts';
import { useResponsiveSize } from '../core/useResponsiveSize.ts';

/** A sampled curve: values at x = x0 + i dx, or at the given xs. */
export interface CanvasSeries {
  values: ArrayLike<number>;
  x0?: number;
  dx?: number;
  xs?: ArrayLike<number>;
  /** Number of leading points drawn; all by default. */
  count?: number;
  color: string;
  width?: number;
  alpha?: number;
  /** Draws a staircase that holds each value until the next x. */
  step?: boolean;
  dashed?: boolean;
  /** Draws isolated dots instead of a line. */
  dots?: boolean;
}

export interface CanvasBand {
  x0: number;
  dx: number;
  lower: ArrayLike<number>;
  upper: ArrayLike<number>;
  color: string;
  alpha?: number;
}

export interface CanvasMark {
  x: number;
  y: number;
  color: string;
  radius?: number;
}

export interface CanvasRule {
  value: number;
  color: string;
  dashed?: boolean;
  label?: string;
}

interface LineCanvasProps {
  series: readonly CanvasSeries[];
  xDomain: [number, number];
  yDomain: [number, number];
  label: string;
  xLabel?: string;
  bands?: readonly CanvasBand[];
  marks?: readonly CanvasMark[];
  vRules?: readonly CanvasRule[];
  hRules?: readonly CanvasRule[];
  logX?: boolean;
  logY?: boolean;
  aspect?: number;
  minHeight?: number;
  maxHeight?: number;
}

const MARGIN = { top: 12, right: 16, bottom: 44, left: 56 };

function powersOfTen(lo: number, hi: number): number[] {
  const result: number[] = [];
  for (let e = Math.ceil(Math.log10(lo)); e <= Math.floor(Math.log10(hi)); e += 1) {
    result.push(10 ** e);
  }
  return result;
}

/**
 * Curves with thousands of points on a canvas. When a curve has many more
 * points than pixels, each pixel column is drawn from its minimum to its
 * maximum, so rough paths keep their true visual roughness instead of the
 * smoothing a plain subsample would introduce.
 */
export function LineCanvas({
  series,
  xDomain,
  yDomain,
  label,
  xLabel = 'Tiempo t',
  bands = [],
  marks = [],
  vRules = [],
  hRules = [],
  logX = false,
  logY = false,
  aspect = 0.5,
  minHeight = 220,
  maxHeight = 420,
}: LineCanvasProps) {
  const [containerRef, size] = useResponsiveSize<HTMLDivElement>();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const theme = useThemeColors();
  const width = size.width;
  const height = Math.round(Math.max(minHeight, Math.min(maxHeight, width * aspect)));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || width === 0) return;
    const context = prepareCanvas(canvas, width, height);
    if (!context) return;
    const colors = canvasTheme();
    const plotWidth = Math.max(10, width - MARGIN.left - MARGIN.right);
    const bottom = height - MARGIN.bottom;
    const x = (logX ? scaleLog() : scaleLinear())
      .domain(xDomain)
      .range([MARGIN.left, MARGIN.left + plotWidth]);
    const y = (logY ? scaleLog() : scaleLinear()).domain(yDomain).range([bottom, MARGIN.top]);
    drawLeftAxis(context, y, MARGIN.left, plotWidth, colors);
    drawBottomAxis(
      context,
      x,
      bottom,
      colors,
      xLabel,
      Math.max(3, Math.min(8, Math.round(plotWidth / 70))),
      logX ? powersOfTen(xDomain[0], xDomain[1]) : undefined,
    );
    context.save();
    context.beginPath();
    context.rect(MARGIN.left, MARGIN.top, plotWidth, bottom - MARGIN.top);
    context.clip();

    for (const band of bands) {
      const n = Math.min(band.lower.length, band.upper.length);
      if (n < 2) continue;
      context.fillStyle = resolveColor(band.color);
      context.globalAlpha = band.alpha ?? 0.16;
      context.beginPath();
      for (let i = 0; i < n; i += 1) {
        const px = x(band.x0 + i * band.dx);
        const py = y(band.upper[i] ?? 0);
        if (i === 0) context.moveTo(px, py);
        else context.lineTo(px, py);
      }
      for (let i = n - 1; i >= 0; i -= 1) context.lineTo(x(band.x0 + i * band.dx), y(band.lower[i] ?? 0));
      context.closePath();
      context.fill();
    }
    context.globalAlpha = 1;

    for (const rule of hRules) {
      context.strokeStyle = resolveColor(rule.color);
      context.lineWidth = 1.5;
      context.setLineDash(rule.dashed ? [6, 4] : []);
      context.beginPath();
      context.moveTo(MARGIN.left, y(rule.value));
      context.lineTo(MARGIN.left + plotWidth, y(rule.value));
      context.stroke();
    }
    for (const rule of vRules) {
      context.strokeStyle = resolveColor(rule.color);
      context.lineWidth = 1.5;
      context.setLineDash(rule.dashed ? [5, 4] : []);
      context.beginPath();
      context.moveTo(x(rule.value), MARGIN.top);
      context.lineTo(x(rule.value), bottom);
      context.stroke();
    }
    context.setLineDash([]);

    const xAt = (s: CanvasSeries, i: number) =>
      s.xs ? (s.xs[i] ?? 0) : (s.x0 ?? 0) + i * (s.dx ?? 1);
    const clampY = (value: number) => {
      if (!Number.isFinite(value)) return value > 0 ? MARGIN.top - 10 : bottom + 10;
      if (logY && value <= 0) return bottom + 10;
      return Math.max(MARGIN.top - 10, Math.min(bottom + 10, y(value)));
    };
    for (const s of series) {
      const n = Math.min(s.values.length, s.count ?? s.values.length, s.xs?.length ?? Infinity);
      if (n < 1) continue;
      const color = resolveColor(s.color);
      context.globalAlpha = s.alpha ?? 1;
      if (s.dots) {
        context.fillStyle = color;
        for (let i = 0; i < n; i += 1) {
          context.beginPath();
          context.arc(x(xAt(s, i)), clampY(s.values[i] ?? 0), s.width ?? 2.5, 0, 2 * Math.PI);
          context.fill();
        }
        continue;
      }
      context.strokeStyle = color;
      context.lineWidth = s.width ?? 1.5;
      context.setLineDash(s.dashed ? [6, 4] : []);
      context.lineJoin = 'round';
      context.beginPath();
      const dense = !s.step && n > plotWidth * 3;
      if (dense) {
        // Min-max envelope per pixel column.
        let column = Math.floor(x(xAt(s, 0)));
        let lo = s.values[0] ?? 0;
        let hi = lo;
        let first = true;
        const flush = () => {
          const top = clampY(hi);
          const low = clampY(lo);
          if (first) {
            context.moveTo(column, low);
            first = false;
          } else context.lineTo(column, low);
          context.lineTo(column, top);
        };
        for (let i = 1; i < n; i += 1) {
          const px = Math.floor(x(xAt(s, i)));
          const value = s.values[i] ?? 0;
          if (px !== column) {
            flush();
            column = px;
            lo = value;
            hi = value;
          } else {
            lo = Math.min(lo, value);
            hi = Math.max(hi, value);
          }
        }
        flush();
      } else {
        for (let i = 0; i < n; i += 1) {
          const px = x(xAt(s, i));
          const py = clampY(s.values[i] ?? 0);
          if (i === 0) context.moveTo(px, py);
          else if (s.step) {
            context.lineTo(px, clampY(s.values[i - 1] ?? 0));
            context.lineTo(px, py);
          } else context.lineTo(px, py);
        }
      }
      context.stroke();
    }
    context.globalAlpha = 1;
    context.setLineDash([]);

    const background = resolveColor('var(--color-bg)');
    for (const mark of marks) {
      context.fillStyle = resolveColor(mark.color);
      context.strokeStyle = background;
      context.lineWidth = 1;
      context.beginPath();
      context.arc(x(mark.x), clampY(mark.y), mark.radius ?? 4, 0, 2 * Math.PI);
      context.fill();
      context.stroke();
    }
    context.restore();

    context.font = colors.font;
    context.textBaseline = 'bottom';
    for (const rule of [...hRules].filter((r) => r.label)) {
      context.fillStyle = resolveColor(rule.color);
      context.textAlign = 'right';
      context.fillText(rule.label ?? '', MARGIN.left + plotWidth - 4, y(rule.value) - 3);
    }
    context.textBaseline = 'top';
    for (const rule of [...vRules].filter((r) => r.label)) {
      context.fillStyle = resolveColor(rule.color);
      context.textAlign = x(rule.value) > MARGIN.left + plotWidth / 2 ? 'right' : 'left';
      const offset = context.textAlign === 'right' ? -4 : 4;
      context.fillText(rule.label ?? '', x(rule.value) + offset, MARGIN.top + 2);
    }
  }, [
    width,
    height,
    series,
    xDomain,
    yDomain,
    xLabel,
    bands,
    marks,
    vRules,
    hRules,
    logX,
    logY,
    theme,
  ]);

  return (
    <div ref={containerRef} style={{ width: '100%' }}>
      <canvas ref={canvasRef} data-viz="" role="img" aria-label={label} />
    </div>
  );
}
