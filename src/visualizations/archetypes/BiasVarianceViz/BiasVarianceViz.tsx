import type { VisualizationProps } from '../../types.ts';
import { CurvesView } from './CurvesView.tsx';
import { DartsView } from './DartsView.tsx';
import { DecompositionView } from './DecompositionView.tsx';
import { DoubleDescentView } from './DoubleDescentView.tsx';
import { ErmView } from './ErmView.tsx';
import { FitView } from './FitView.tsx';
import { InductiveBiasView } from './InductiveBiasView.tsx';
import { LossesView } from './LossesView.tsx';
import { RegularizationView } from './RegularizationView.tsx';
import type { BiasVarianceConfig } from './schema.ts';

/**
 * How a model generalizes from data: polynomial fits of growing degree,
 * training and test error curves, the dartboard and the exact decomposition
 * of bias and variance, double descent, ridge regularization, loss
 * functions, empirical risk minimization and the inductive bias of
 * different learners.
 */
export default function BiasVarianceViz({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as BiasVarianceConfig;
  switch (config.modo) {
    case 'ajuste':
      return <FitView config={config} conceptId={conceptId} title={title} />;
    case 'curvas':
      return <CurvesView config={config} conceptId={conceptId} title={title} />;
    case 'dardos':
      return <DartsView config={config} conceptId={conceptId} title={title} />;
    case 'descomposicion':
      return <DecompositionView config={config} conceptId={conceptId} title={title} />;
    case 'doble-descenso':
      return <DoubleDescentView config={config} conceptId={conceptId} title={title} />;
    case 'regularizacion':
      return <RegularizationView config={config} conceptId={conceptId} title={title} />;
    case 'perdidas':
      return <LossesView config={config} title={title} />;
    case 'riesgo-empirico':
      return <ErmView config={config} title={title} />;
    case 'sesgo-inductivo':
      return <InductiveBiasView config={config} conceptId={conceptId} title={title} />;
  }
}
