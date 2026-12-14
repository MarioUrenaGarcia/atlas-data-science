import type { VisualizationProps } from '../../types.ts';
import { CheckView } from './CheckView.tsx';
import { PosteriorPredictiveView } from './PosteriorPredictiveView.tsx';
import { PriorPredictiveView } from './PriorPredictiveView.tsx';
import type { PredictiveLabConfig } from './schema.ts';

/**
 * Predictive distributions built by two-stage simulation: draw a parameter,
 * then draw data with it. The posterior predictive forecasts new data, the
 * prior predictive shows what a prior implies before seeing anything, and the
 * posterior predictive check compares replicated data with the observed data.
 */
export default function PredictiveLab({ params, title, conceptId }: VisualizationProps) {
  const config = params as unknown as PredictiveLabConfig;
  switch (config.modo) {
    case 'posterior':
      return <PosteriorPredictiveView title={title} config={config} conceptId={conceptId} />;
    case 'previa':
      return <PriorPredictiveView title={title} config={config} conceptId={conceptId} />;
    case 'chequeo':
      return <CheckView title={title} config={config} conceptId={conceptId} />;
  }
}
