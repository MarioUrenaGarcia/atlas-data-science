import type { RegressionData } from '../../../lib/ml/datasets.ts';
import type { PlotScales } from '../../core/svg/FunctionPlot.tsx';

interface DotsProps {
  scales: PlotScales;
  data: RegressionData;
  color: string;
  radius?: number;
  opacity?: number;
}

/** Scatter of regression data on a function plot. */
export function Dots({ scales, data, color, radius = 3.5, opacity = 0.9 }: DotsProps) {
  return (
    <g aria-hidden="true">
      {data.x.map((x, i) => (
        <circle
          key={i}
          cx={scales.x(x)}
          cy={scales.y(data.y[i] ?? 0)}
          r={radius}
          fill={color}
          fillOpacity={opacity}
          stroke="var(--color-surface)"
          strokeWidth={radius > 2.5 ? 1 : 0}
        />
      ))}
    </g>
  );
}

