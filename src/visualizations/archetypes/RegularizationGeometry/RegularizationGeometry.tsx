import type { VisualizationProps } from '../../types.ts';
import { BudgetView } from './BudgetView.tsx';
import { OverfitView } from './OverfitView.tsx';
import { PathView } from './PathView.tsx';
import { PenaltyPlaneView } from './PenaltyPlaneView.tsx';
import type { RegularizationConfig } from './schema.ts';

/**
 * Penalized regression: overfitting with too many predictors, the ridge,
 * lasso and elastic net penalties as regions on the plane of two
 * coefficients, the constrained form of L1 against L2, and the paths of
 * the coefficients as lambda changes.
 */
export default function RegularizationGeometry({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as RegularizationConfig;
  switch (config.modo) {
    case 'sobreajuste':
      return <OverfitView config={config} conceptId={conceptId} title={title} />;
    case 'ridge':
    case 'lasso':
    case 'elastic-net':
      return <PenaltyPlaneView config={config} title={title} mode={config.modo} />;
    case 'geometria':
      return <BudgetView config={config} title={title} />;
    case 'trayectoria':
      return <PathView config={config} conceptId={conceptId} title={title} />;
  }
}
