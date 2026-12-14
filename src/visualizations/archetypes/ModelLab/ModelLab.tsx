import type { VisualizationProps } from '../../types.ts';
import { ComparisonView } from './ComparisonView.tsx';
import { FactorView } from './FactorView.tsx';
import type { ModelLabConfig } from './schema.ts';

/**
 * Bayesian model comparison for a proportion: the Bayes factor between two
 * models as the trials arrive, posterior probabilities of several models,
 * and predictions averaged over models with those probabilities as weights.
 */
export default function ModelLab({ params, title }: VisualizationProps) {
  const config = params as unknown as ModelLabConfig;
  return config.modo === 'factor' ? (
    <FactorView title={title} config={config} />
  ) : (
    <ComparisonView title={title} config={config} />
  );
}
