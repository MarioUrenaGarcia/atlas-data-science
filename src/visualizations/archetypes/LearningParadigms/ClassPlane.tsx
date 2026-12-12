import type { ReactNode } from 'react';
import type { LabeledPoint } from '../../../lib/ml/datasets.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FunctionPlot, type PlotScales } from '../../core/svg/FunctionPlot.tsx';
import { classColor } from './planeData.ts';

const CELLS_X = 48;
const CELLS_Y = 30;

interface ClassPlaneProps {
  xDomain: [number, number];
  yDomain: [number, number];
  label: string;
  points: readonly LabeledPoint[];
  /** Probability of class 1, or a class index when `discrete` is set, at each place of the plane. */
  region?: (x: number, y: number) => number;
  discrete?: boolean;
  /** Draws points without their class color, as unlabeled data. */
  unlabeled?: boolean;
  interactive?: boolean;
  children?: (scales: PlotScales) => ReactNode;
}

/**
 * Scatter of labeled points over the decision regions of a classifier.
 * Regions are painted as a coarse grid of cells tinted by the predicted
 * class, with the tint growing with the classifier's confidence.
 */
export function ClassPlane({
  xDomain,
  yDomain,
  label,
  points,
  region,
  discrete = false,
  unlabeled = false,
  interactive = false,
  children,
}: ClassPlaneProps) {
  return (
    <FunctionPlot
      xDomain={xDomain}
      yDomain={yDomain}
      aspect={0.62}
      interactive={interactive}
      xLabel="x₁"
      label={label}
      curves={[]}
      background={({ x, y }) => {
        if (!region) return null;
        const dx = (xDomain[1] - xDomain[0]) / CELLS_X;
        const dy = (yDomain[1] - yDomain[0]) / CELLS_Y;
        const cells = [];
        for (let i = 0; i < CELLS_X; i += 1) {
          for (let j = 0; j < CELLS_Y; j += 1) {
            const cx = xDomain[0] + (i + 0.5) * dx;
            const cy = yDomain[0] + (j + 0.5) * dy;
            const value = region(cx, cy);
            const cls = discrete ? Math.round(value) : value >= 0.5 ? 1 : 0;
            const confidence = discrete ? 1 : Math.abs(value - 0.5) * 2;
            cells.push(
              <rect
                key={`${i}-${j}`}
                x={x(xDomain[0] + i * dx)}
                y={y(yDomain[0] + (j + 1) * dy)}
                width={x(dx) - x(0) + 0.6}
                height={y(0) - y(dy) + 0.6}
                fill={classColor(cls)}
                fillOpacity={0.06 + 0.16 * confidence}
              />,
            );
          }
        }
        return <g aria-hidden="true">{cells}</g>;
      }}
    >
      {(scales) => (
        <>
          <g aria-hidden="true">
            {points.map((p, i) => (
              <circle
                key={i}
                cx={scales.x(p.x)}
                cy={scales.y(p.y)}
                r={3.5}
                fill={unlabeled ? DATA_COLORS.neutral : classColor(p.label)}
                stroke="var(--color-surface)"
                strokeWidth={1}
              />
            ))}
          </g>
          {children?.(scales)}
        </>
      )}
    </FunctionPlot>
  );
}
