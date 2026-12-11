import type { ScaleLinear } from 'd3-scale';

interface BandProps {
  xs: readonly number[];
  mean: readonly number[];
  sd: readonly number[];
  x: ScaleLinear<number, number>;
  y: ScaleLinear<number, number>;
  color: string;
  /** Half-width of the band in standard deviations. */
  width?: number;
}

const DEFAULT_WIDTH = 2;

/** Mean curve with a shaded band of plus or minus width standard deviations. */
export function Band({ xs, mean, sd, x, y, color, width = DEFAULT_WIDTH }: BandProps) {
  const upper = xs.map((xi, i) => `${x(xi)},${y((mean[i] ?? 0) + width * (sd[i] ?? 0))}`);
  const lower = xs.map((xi, i) => `${x(xi)},${y((mean[i] ?? 0) - width * (sd[i] ?? 0))}`).reverse();
  const line = xs.map((xi, i) => `${x(xi)},${y(mean[i] ?? 0)}`).join(' ');
  return (
    <g aria-hidden="true">
      <polygon points={[...upper, ...lower].join(' ')} fill={color} fillOpacity={0.18} />
      <polyline points={line} fill="none" stroke={color} strokeWidth={3} />
    </g>
  );
}
