import { useEffect, useRef } from 'react';
import { useThemeColors } from '../../../components/graph/useThemeColors.ts';
import { canvasTheme, prepareCanvas } from '../../core/canvas.ts';
import { DATA_COLORS, resolveColor } from '../../core/colors.ts';
import { useResponsiveSize } from '../../core/useResponsiveSize.ts';

interface TrailCanvasProps {
  /** Coordinates of the walk, `dimension` numbers per step. */
  coordinates: Int32Array;
  dimension: 2 | 3;
  revealed: number;
  /** Rotation angle of the 3D view around the vertical axis, in radians. */
  angle: number;
  /** Half-width of the visible region in lattice units. */
  extent: number;
  label: string;
}

const TILT = 0.45;

/**
 * Trail of a lattice walk. In three dimensions the points are rotated around
 * the vertical axis and tilted, then projected orthographically, and the
 * color fades with depth so the eye can read the third coordinate.
 */
export function TrailCanvas({
  coordinates,
  dimension,
  revealed,
  angle,
  extent,
  label,
}: TrailCanvasProps) {
  const [containerRef, size] = useResponsiveSize<HTMLDivElement>();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const theme = useThemeColors();
  const width = size.width;
  const height = Math.round(Math.max(280, Math.min(520, width * 0.8)));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || width === 0) return;
    const context = prepareCanvas(canvas, width, height);
    if (!context) return;
    const colors = canvasTheme();
    const scale = (Math.min(width, height) / 2 - 16) / Math.max(4, extent);
    const cx = width / 2;
    const cy = height / 2;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const cosT = Math.cos(TILT);
    const sinT = Math.sin(TILT);
    const project = (i: number): [number, number, number] => {
      const x = coordinates[i * dimension] ?? 0;
      const y = coordinates[i * dimension + 1] ?? 0;
      if (dimension === 2) return [cx + x * scale, cy - y * scale, 0];
      const z = coordinates[i * dimension + 2] ?? 0;
      const rx = x * cosA - y * sinA;
      const ry = x * sinA + y * cosA;
      const screenY = z * cosT - ry * sinT;
      return [cx + rx * scale, cy - screenY * scale, ry * cosT + z * sinT];
    };

    if (dimension === 3) {
      // Faint axes give the projection a frame of reference.
      context.strokeStyle = colors.grid;
      context.lineWidth = 1;
      for (let axis = 0; axis < 3; axis += 1) {
        const end = [0, 0, 0];
        end[axis] = extent;
        const x = end[0] ?? 0;
        const y = end[1] ?? 0;
        const z = end[2] ?? 0;
        const rx = x * cosA - y * sinA;
        const ry = x * sinA + y * cosA;
        context.beginPath();
        context.moveTo(cx - rx * scale, cy + (z * cosT - ry * sinT) * scale);
        context.lineTo(cx + rx * scale, cy - (z * cosT - ry * sinT) * scale);
        context.stroke();
      }
    } else {
      context.strokeStyle = colors.grid;
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(16, cy);
      context.lineTo(width - 16, cy);
      context.moveTo(cx, 16);
      context.lineTo(cx, height - 16);
      context.stroke();
    }

    const color = resolveColor(DATA_COLORS.primary);
    const count = Math.min(revealed, coordinates.length / dimension - 1);
    context.lineWidth = 1.2;
    context.strokeStyle = color;
    let previous = project(0);
    for (let i = 1; i <= count; i += 1) {
      const point = project(i);
      // Older steps are lighter so the direction of travel is visible.
      context.globalAlpha = 0.2 + 0.8 * (i / Math.max(1, count));
      if (dimension === 3)
        context.globalAlpha *= 0.55 + 0.45 * Math.tanh(point[2] / Math.max(1, extent));
      context.beginPath();
      context.moveTo(previous[0], previous[1]);
      context.lineTo(point[0], point[1]);
      context.stroke();
      previous = point;
    }
    context.globalAlpha = 1;
    const origin = project(0);
    context.fillStyle = resolveColor(DATA_COLORS.highlight);
    context.beginPath();
    context.arc(origin[0], origin[1], 5, 0, 2 * Math.PI);
    context.fill();
    context.fillStyle = resolveColor(DATA_COLORS.secondary);
    context.beginPath();
    context.arc(previous[0], previous[1], 5, 0, 2 * Math.PI);
    context.fill();
    context.fillStyle = colors.text;
    context.font = colors.font;
    context.textAlign = 'left';
    context.textBaseline = 'top';
    context.fillText(`${count} pasos`, 8, 8);
  }, [coordinates, dimension, revealed, angle, extent, width, height, theme]);

  return (
    <div ref={containerRef} style={{ width: '100%' }}>
      <canvas ref={canvasRef} data-viz="" role="img" aria-label={label} />
    </div>
  );
}
