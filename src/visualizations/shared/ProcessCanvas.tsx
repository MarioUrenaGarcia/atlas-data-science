import { scaleLinear } from 'd3-scale';
import { useEffect, useRef } from 'react';
import { useThemeColors } from '../../components/graph/useThemeColors.ts';
import { canvasTheme, drawBottomAxis, drawLeftAxis, prepareCanvas } from '../core/canvas.ts';
import { resolveColor } from '../core/colors.ts';
import { useResponsiveSize } from '../core/useResponsiveSize.ts';

/** How each realization is drawn: joined segments, a staircase or isolated dots. */
export type PathStyle = 'line' | 'step' | 'dots';

/** Curves indexed like the paths, such as an ensemble mean and its band. */
export interface ProcessBand {
  lower: ArrayLike<number>;
  upper: ArrayLike<number>;
  center?: ArrayLike<number>;
  color: string;
  dashed?: boolean;
  fill?: boolean;
}

export interface ProcessCut {
  t: number;
  color: string;
  label?: string;
}

export interface ProcessInterval {
  from: number;
  to: number;
  color: string;
  label?: string;
}

export interface ProcessMarker {
  path: number;
  index: number;
  color: string;
}

export interface ProcessCanvasProps {
  /** Time of each index, shared by all paths. */
  times: ArrayLike<number>;
  paths: readonly ArrayLike<number>[];
  /** Number of leading indices drawn for every path. */
  revealed: number;
  yDomain: [number, number];
  label: string;
  xLabel?: string;
  pathStyle?: PathStyle;
  /** Colors of the leading paths, drawn thick; the rest are faded and neutral. */
  highlightColors?: readonly string[];
  /** Per-path colors that override the faded neutral color of the rest. */
  pathColors?: readonly (string | null)[];
  /** Index after which the first path is drawn faded and dashed, as a future not yet known. */
  futureFrom?: number | null;
  /** Visible indices of the first path when it is revealed at its own pace. */
  leadRevealed?: number | null;
  bands?: readonly ProcessBand[];
  cuts?: readonly ProcessCut[];
  intervals?: readonly ProcessInterval[];
  levels?: readonly { y: number; color: string; dashed?: boolean; label?: string }[];
  markers?: readonly ProcessMarker[];
  aspect?: number;
  minHeight?: number;
  maxHeight?: number;
  /** Ticks of the vertical axis, for small integer state spaces. */
  yTicks?: number;
}

const MARGIN = { top: 14, right: 16, bottom: 44, left: 48 };
const DEFAULT_HIGHLIGHTS = ['var(--data-1)', 'var(--data-3)', 'var(--data-4)'] as const;

/**
 * Realizations of a process on a shared time grid, drawn on a canvas so
 * that hundreds of paths stay fast. It adds the decorations the process
 * views need: vertical cuts at fixed times, shaded intervals, ensemble bands,
 * horizontal levels and a faded future.
 */
export function ProcessCanvas({
  times,
  paths,
  revealed,
  yDomain,
  label,
  xLabel = 't',
  pathStyle = 'line',
  highlightColors = DEFAULT_HIGHLIGHTS,
  pathColors,
  futureFrom = null,
  leadRevealed = null,
  bands = [],
  cuts = [],
  intervals = [],
  levels = [],
  markers = [],
  aspect = 0.5,
  minHeight = 220,
  maxHeight = 400,
  yTicks = 5,
}: ProcessCanvasProps) {
  const [containerRef, size] = useResponsiveSize<HTMLDivElement>();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const theme = useThemeColors();
  const width = size.width;
  const height = Math.round(Math.max(minHeight, Math.min(maxHeight, width * aspect)));

  useEffect(() => {
    const canvas = canvasRef.current;
    const length = times.length;
    if (!canvas || width === 0 || length === 0) return;
    const context = prepareCanvas(canvas, width, height);
    if (!context) return;
    const colors = canvasTheme();
    const plotWidth = Math.max(10, width - MARGIN.left - MARGIN.right);
    const t0 = times[0] ?? 0;
    const t1 = times[length - 1] ?? 1;
    const x = scaleLinear()
      .domain([t0, t1 > t0 ? t1 : t0 + 1])
      .range([MARGIN.left, MARGIN.left + plotWidth]);
    const y = scaleLinear()
      .domain(yDomain)
      .range([height - MARGIN.bottom, MARGIN.top]);
    const top = MARGIN.top;
    const bottom = height - MARGIN.bottom;

    for (const interval of intervals) {
      context.fillStyle = resolveColor(interval.color);
      context.globalAlpha = 0.14;
      context.fillRect(x(interval.from), top, x(interval.to) - x(interval.from), bottom - top);
      context.globalAlpha = 1;
      if (interval.label) {
        context.fillStyle = resolveColor(interval.color);
        context.font = '600 11px Inter, system-ui, sans-serif';
        context.textAlign = 'center';
        context.textBaseline = 'top';
        context.fillText(interval.label, (x(interval.from) + x(interval.to)) / 2, top + 2);
      }
    }

    drawLeftAxis(context, y, MARGIN.left, plotWidth, colors, yTicks);
    drawBottomAxis(context, x, bottom, colors, xLabel, Math.max(3, Math.round(plotWidth / 80)));

    context.save();
    context.beginPath();
    context.rect(MARGIN.left, top, plotWidth, bottom - top);
    context.clip();

    for (const level of levels) {
      context.strokeStyle = resolveColor(level.color);
      context.lineWidth = 1.5;
      context.setLineDash(level.dashed ? [6, 4] : []);
      context.beginPath();
      context.moveTo(MARGIN.left, y(level.y));
      context.lineTo(MARGIN.left + plotWidth, y(level.y));
      context.stroke();
      context.setLineDash([]);
      if (level.label) {
        context.fillStyle = resolveColor(level.color);
        context.font = '600 11px Inter, system-ui, sans-serif';
        context.textAlign = 'right';
        context.textBaseline = 'bottom';
        context.fillText(level.label, MARGIN.left + plotWidth - 4, y(level.y) - 3);
      }
    }

    for (const band of bands) {
      const color = resolveColor(band.color);
      const count = Math.min(length, band.lower.length, band.upper.length);
      if (band.fill) {
        context.fillStyle = color;
        context.globalAlpha = 0.14;
        context.beginPath();
        for (let i = 0; i < count; i += 1) {
          const px = x(times[i] ?? 0);
          const py = y(band.upper[i] ?? 0);
          if (i === 0) context.moveTo(px, py);
          else context.lineTo(px, py);
        }
        for (let i = count - 1; i >= 0; i -= 1)
          context.lineTo(x(times[i] ?? 0), y(band.lower[i] ?? 0));
        context.closePath();
        context.fill();
        context.globalAlpha = 1;
      }
      context.strokeStyle = color;
      context.lineWidth = 1.6;
      context.setLineDash(band.dashed ? [6, 4] : []);
      const edges = band.center ? [band.lower, band.upper, band.center] : [band.lower, band.upper];
      for (const edge of edges) {
        context.beginPath();
        for (let i = 0; i < count; i += 1) {
          const px = x(times[i] ?? 0);
          const py = y(edge[i] ?? 0);
          if (i === 0) context.moveTo(px, py);
          else context.lineTo(px, py);
        }
        context.stroke();
      }
      context.setLineDash([]);
    }

    const visible = Math.min(length, Math.max(0, revealed));
    const neutral = resolveColor('var(--data-neutral)');
    const faded = Math.max(0.1, Math.min(0.45, 10 / Math.max(1, paths.length)));
    const draw = (
      path: ArrayLike<number>,
      color: string,
      lineWidth: number,
      alpha: number,
      from: number,
      to: number,
      dashed = false,
    ) => {
      if (to - from < 1 && pathStyle !== 'dots') return;
      context.globalAlpha = alpha;
      context.strokeStyle = color;
      context.fillStyle = color;
      context.lineWidth = lineWidth;
      context.setLineDash(dashed ? [4, 4] : []);
      if (pathStyle === 'dots') {
        const radius = Math.max(1.5, lineWidth + 0.6);
        for (let i = from; i < to; i += 1) {
          context.beginPath();
          context.arc(x(times[i] ?? 0), y(path[i] ?? 0), radius, 0, 2 * Math.PI);
          context.fill();
        }
        // Thin connectors help the eye follow each discrete-time path.
        context.globalAlpha = alpha * 0.35;
      }
      context.beginPath();
      for (let i = from; i < to; i += 1) {
        const px = x(times[i] ?? 0);
        const py = y(path[i] ?? 0);
        if (i === from) context.moveTo(px, py);
        else if (pathStyle === 'step') {
          context.lineTo(px, y(path[i - 1] ?? 0));
          context.lineTo(px, py);
        } else context.lineTo(px, py);
      }
      context.stroke();
      context.setLineDash([]);
      context.globalAlpha = 1;
    };

    const highlighted = highlightColors.length;
    paths.forEach((path, index) => {
      if (index < highlighted) return;
      const custom = pathColors?.[index];
      draw(path, custom ? resolveColor(custom) : neutral, 1, custom ? 0.7 : faded, 0, visible);
    });
    paths.slice(0, highlighted).forEach((path, index) => {
      const color = resolveColor(pathColors?.[index] ?? highlightColors[index] ?? 'var(--data-1)');
      if (index === 0 && futureFrom !== null) {
        const split = Math.min(visible, futureFrom + 1);
        draw(path, color, 2, 0.95, 0, split);
        draw(path, neutral, 1.5, 0.6, Math.max(0, split - 1), visible, true);
      } else {
        const own = index === 0 && leadRevealed !== null ? Math.min(length, leadRevealed) : visible;
        draw(path, color, pathStyle === 'dots' ? 1.6 : 2, 0.95, 0, own);
      }
    });

    for (const marker of markers) {
      const path = paths[marker.path];
      const limit = marker.path === 0 && leadRevealed !== null ? leadRevealed : visible;
      if (!path || marker.index >= limit) continue;
      context.fillStyle = resolveColor(marker.color);
      context.strokeStyle = resolveColor('var(--color-bg)');
      context.lineWidth = 1.5;
      context.beginPath();
      context.arc(x(times[marker.index] ?? 0), y(path[marker.index] ?? 0), 5, 0, 2 * Math.PI);
      context.fill();
      context.stroke();
    }
    context.restore();

    for (const cut of cuts) {
      const px = Math.round(x(cut.t)) + 0.5;
      context.strokeStyle = resolveColor(cut.color);
      context.lineWidth = 2;
      context.setLineDash([5, 3]);
      context.beginPath();
      context.moveTo(px, top);
      context.lineTo(px, bottom);
      context.stroke();
      context.setLineDash([]);
      if (cut.label) {
        context.fillStyle = resolveColor(cut.color);
        context.font = '600 12px Inter, system-ui, sans-serif';
        context.textAlign = px > MARGIN.left + plotWidth - 30 ? 'right' : 'left';
        context.textBaseline = 'top';
        context.fillText(cut.label, px + (context.textAlign === 'right' ? -4 : 4), top + 2);
      }
    }
  }, [
    width,
    height,
    times,
    paths,
    revealed,
    yDomain,
    xLabel,
    pathStyle,
    highlightColors,
    pathColors,
    futureFrom,
    leadRevealed,
    bands,
    cuts,
    intervals,
    levels,
    markers,
    theme,
    yTicks,
  ]);

  return (
    <div ref={containerRef} style={{ width: '100%' }}>
      <canvas ref={canvasRef} data-viz="" role="img" aria-label={label} />
    </div>
  );
}
