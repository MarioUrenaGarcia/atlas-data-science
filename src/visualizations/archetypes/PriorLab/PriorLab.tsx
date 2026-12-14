import type { VisualizationProps } from '../../types.ts';
import { ElicitView } from './ElicitView.tsx';
import { ImproperView } from './ImproperView.tsx';
import { ReferenceView } from './ReferenceView.tsx';
import { ScalesView } from './ScalesView.tsx';
import type { PriorLabConfig } from './schema.ts';
import { SensitivityView } from './SensitivityView.tsx';
import { WeakView } from './WeakView.tsx';

/**
 * Choosing a prior: flat priors and the scale they are flat on, Jeffreys'
 * invariant prior, weakly informative priors, improper priors and when they
 * still give a posterior, reference priors for a normal scale, eliciting a
 * prior from an expert and checking how much the conclusion depends on it.
 */
export default function PriorLab({ params, title }: VisualizationProps) {
  const config = params as unknown as PriorLabConfig;
  switch (config.modo) {
    case 'no-informativo':
    case 'jeffreys':
      return <ScalesView title={title} config={config} />;
    case 'debil':
      return <WeakView title={title} config={config} />;
    case 'impropio':
      return <ImproperView title={title} config={config} />;
    case 'referencia':
      return <ReferenceView title={title} config={config} />;
    case 'elicitacion':
      return <ElicitView title={title} config={config} />;
    case 'sensibilidad':
      return <SensitivityView title={title} config={config} />;
  }
}
