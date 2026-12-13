import type { VisualizationProps } from '../../types.ts';
import { EvidenceView } from './EvidenceView.tsx';
import type { PosteriorExplorerConfig } from './schema.ts';
import { SequentialView } from './SequentialView.tsx';
import { UpdateView } from './UpdateView.tsx';

/**
 * Continuous Bayesian updating in the beta-binomial model: frequentist and
 * Bayesian intervals side by side, the role of the prior, the likelihood as a
 * function of the parameter, the posterior and its summaries, the evidence as
 * a prior predictive probability, and sequential updating.
 */
export default function PosteriorExplorer({ params, title }: VisualizationProps) {
  const config = params as unknown as PosteriorExplorerConfig;
  switch (config.modo) {
    case 'evidencia':
      return <EvidenceView title={title} config={config} />;
    case 'secuencial':
      return <SequentialView title={title} config={config} />;
    default:
      return <UpdateView title={title} mode={config.modo} config={config} />;
  }
}
