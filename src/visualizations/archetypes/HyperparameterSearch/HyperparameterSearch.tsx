import type { VisualizationProps } from '../../types.ts';
import { BayesOptView } from './BayesOptView.tsx';
import { GridRandomView } from './GridRandomView.tsx';
import { HalvingView } from './HalvingView.tsx';
import type { HyperparameterConfig } from './schema.ts';

/**
 * Strategies for choosing hyperparameters: grid and random search with the
 * same budget, Bayesian optimization with a Gaussian process surrogate and
 * expected improvement, and successive halving of training budgets.
 */
export default function HyperparameterSearch({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as HyperparameterConfig;
  switch (config.modo) {
    case 'rejilla':
    case 'aleatoria':
      return <GridRandomView config={config} conceptId={conceptId} title={title} initialMethod={config.modo} />;
    case 'bayesiana':
      return <BayesOptView config={config} title={title} />;
    case 'halving':
      return <HalvingView config={config} conceptId={conceptId} title={title} />;
  }
}
