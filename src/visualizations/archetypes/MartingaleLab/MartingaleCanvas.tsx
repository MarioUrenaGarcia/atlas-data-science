import { scaleLinear } from 'd3-scale';
import { useEffect, useRef } from 'react';
import { useThemeColors } from '../../../components/graph/useThemeColors.ts';
import { canvasTheme, drawBottomAxis, drawLeftAxis, prepareCanvas } from '../../core/canvas.ts';
import { resolveColor } from '../../core/colors.ts';
import { useResponsiveSize } from '../../core/useResponsiveSize.ts';

/** Horizontal reference line, such as M_0, a barrier or a level lambda. */
export interface ReferenceLine {
  value: number;
  color: string;
  dashed?: boolean;
  label?: string;
}

/** A thick curve over time drawn above the paths, such as the ensemble mean. */
export interface OverlayCurve {
  values: ArrayLike<number>;
  color: string;
  dashed?: boolean;
  width?: number;
}

export interface MartingaleCanvasProps {
  /** Each path holds the values at times 0..N in indices 0..N. */
  paths: readonly Float64Array[];
  /** Number of leading time points visible. */
  revealed: number;
  /** Per path, the last time drawn (a stopping time) or null to draw up to `revealed`. */
  ends?: readonly (number | null)[];
  /** Per path color as a CSS variable; neutral when missing. */
  colors?: readonly (string | null)[];
  /** How many leading paths are drawn bold. */
  highlighted?: number;
  highlightColors?: readonly string[];
  yDomain: [number, number];
  /** Last time of the x axis. */
  horizon: number;
  references?: readonly ReferenceLine[];
  overlays?: readonly OverlayCurve[];
  /** Marks the end point of each path that has an end before `revealed`. */
  markEnds?: boolean;
  /** Per path, a time to mark with a dot once revealed, independent of `ends`. */
  marks?: readonly (number | null)[];
  label: string;
  xLabel?: string;
  aspect?: number;
  minHeight?: number;
}

const MARGIN = { top: 12, right: 16, bottom: 44, left: 52 };
const MAX_HEIGHT = 420;
const MARKER_RADIUS = 3.5;
const DEFAULT_HIGHLIGHTS = ['var(--data-1)', 'var(--data-3)', 'var(--data-4)'] as const;

/**
 * Martingale paths indexed by time 0..N on a canvas, with reference lines,
 * overlay curves such as the ensemble mean, and optional stopping times
 * after which a path is no longer drawn.
 */
export function MartingaleCanvas({
  paths,
  revealed,
  ends,
  colors,
  highlighted = 0,
  highlightColors = DEFAULT_HIGHLIGHTS,
  yDomain,
  horizon,
  references = [],
  overlays = [],
  markEnds = false,
  marks,
  label,
  xLabel = 'n',
  aspect = 0.5,
  minHeight = 220,
}: MartingaleCanvasProps) {
  const [containerRef, size] = useResponsiveSize<HTMLDivElement>();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const theme = useThemeColors();
  const width = size.width;
  const height = Math.round(Math.max(minHeight, Math.min(MAX_HEIGHT, width * aspect)));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || width === 0) return;
    const context = prepareCanvas(canvas, width, height);
    if (!context) return;
    const axisTheme = canvasTheme();
    const plotWidth = Math.max(10, width - MARGIN.left - MARGIN.right);
    const x = scaleLinear()
      .domain([0, Math.max(1, horizon)])
      .range([MARGIN.left, MARGIN.left + plotWidth]);
    const y = scaleLinear()
      .domain(yDomain)
      .range([height - MARGIN.bottom, MARGIN.top]);
    drawLeftAxis(context, y, MARGIN.left, plotWidth, axisTheme);
    drawBottomAxis(context, x, height - MARGIN.bottom, axisTheme, xLabel);

    context.save();
    context.beginPath();
    context.rect(MARGIN.left, MARGIN.top - 2, plotWidth, height - MARGIN.top - MARGIN.bottom + 4);
    context.clip();

    // Only about two vertices per pixel are needed for long paths.
    const stride = Math.max(1, Math.floor(horizon / (plotWidth * 2)));
    const lastOf = (index: number) => {
      const end = ends?.[index];
      const limit = Math.min(revealed - 1, horizon);
      return end === null || end === undefined ? limit : Math.min(end, limit);
    };
    const drawPath = (path: Float64Array, last: number) => {
      context.beginPath();
      context.moveTo(x(0), y(path[0] ?? 0));
      for (let n = stride; n <= last; n += stride) context.lineTo(x(n), y(path[n] ?? 0));
      if (last % stride !== 0) context.lineTo(x(last), y(path[last] ?? 0));
      context.stroke();
    };

    const neutral = resolveColor('var(--data-neutral)');
    const faded = Math.max(0.12, Math.min(0.45, 10 / Math.max(1, paths.length)));
    const resolved = new Map<string, string>();
    const colorOf = (css: string) => {
      const known = resolved.get(css);
      if (known) return known;
      const value = resolveColor(css);
      resolved.set(css, value);
      return value;
    };
    context.lineWidth = 1;
    paths.forEach((path, index) => {
      if (index < highlighted) return;
      const css = colors?.[index];
      context.strokeStyle = css ? colorOf(css) : neutral;
      context.globalAlpha = css ? Math.min(0.7, faded * 1.6) : faded;
      drawPath(path, lastOf(index));
    });
    context.globalAlpha = 0.95;
    context.lineWidth = 1.8;
    paths.slice(0, highlighted).forEach((path, index) => {
      context.strokeStyle = colorOf(
        colors?.[index] ?? highlightColors[index % highlightColors.length] ?? 'var(--data-1)',
      );
      drawPath(path, lastOf(index));
    });
    context.globalAlpha = 1;

    for (const reference of references) {
      context.strokeStyle = colorOf(reference.color);
      context.lineWidth = 1.8;
      context.setLineDash(reference.dashed ? [6, 4] : []);
      context.beginPath();
      context.moveTo(MARGIN.left, y(reference.value));
      context.lineTo(MARGIN.left + plotWidth, y(reference.value));
      context.stroke();
      if (reference.label) {
        context.setLineDash([]);
        context.fillStyle = colorOf(reference.color);
        context.font = '600 12px Inter, system-ui, sans-serif';
        context.textAlign = 'right';
        context.textBaseline = 'bottom';
        context.fillText(reference.label, MARGIN.left + plotWidth - 4, y(reference.value) - 3);
      }
    }
    context.setLineDash([]);

    for (const overlay of overlays) {
      context.strokeStyle = colorOf(overlay.color);
      context.lineWidth = overlay.width ?? 3;
      context.setLineDash(overlay.dashed ? [7, 5] : []);
      context.beginPath();
      const last = Math.min(revealed - 1, overlay.values.length - 1);
      for (let n = 0; n <= last; n += 1) {
        const px = x(n);
        const py = y(overlay.values[n] ?? 0);
        if (n === 0) context.moveTo(px, py);
        else context.lineTo(px, py);
      }
      context.stroke();
    }
    context.setLineDash([]);

    const markTimes = marks ?? (markEnds ? ends : undefined);
    if (markTimes) {
      context.strokeStyle = colorOf('var(--color-bg)');
      context.lineWidth = 1;
      paths.forEach((path, index) => {
        const end = markTimes[index];
        if (end === null || end === undefined || end > revealed - 1) return;
        context.fillStyle = colorOf('var(--data-5)');
        context.beginPath();
        context.arc(x(end), y(path[end] ?? 0), MARKER_RADIUS, 0, 2 * Math.PI);
        context.fill();
        context.stroke();
      });
    }
    context.restore();
  }, [
    width,
    height,
    paths,
    revealed,
    ends,
    colors,
    highlighted,
    highlightColors,
    yDomain,
    horizon,
    references,
    overlays,
    markEnds,
    marks,
    xLabel,
    theme,
  ]);

  return (
    <div ref={containerRef} style={{ width: '100%' }}>
      <canvas ref={canvasRef} data-viz="" role="img" aria-label={label} />
    </div>
  );
}
