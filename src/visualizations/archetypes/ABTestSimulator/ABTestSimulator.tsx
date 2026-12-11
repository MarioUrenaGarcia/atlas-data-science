import type { VisualizationProps } from '../../types.ts';
import { AaView } from './AaView.tsx';
import { AbView } from './AbView.tsx';
import { CupedView } from './CupedView.tsx';
import { InterferenceView } from './InterferenceView.tsx';
import { MetricsView } from './MetricsView.tsx';
import { MultivariateView } from './MultivariateView.tsx';
import { NoveltyView } from './NoveltyView.tsx';
import { PeekingView } from './PeekingView.tsx';
import type { ABTestConfig } from './schema.ts';
import { SequentialView } from './SequentialView.tsx';
import { SprtView } from './SprtView.tsx';
import { SrmView } from './SrmView.tsx';

/** Online controlled experiments: traffic arriving, metrics, monitoring and the usual pitfalls. */
export default function ABTestSimulator({ params, title, conceptId }: VisualizationProps) {
  const config = params as unknown as ABTestConfig;
  const props = { title, conceptId };
  switch (config.modo) {
    case 'ab':
      return <AbView config={config} {...props} />;
    case 'metricas':
      return <MetricsView config={config} {...props} />;
    case 'espiar':
      return <PeekingView config={config} {...props} />;
    case 'secuencial':
      return <SequentialView config={config} {...props} />;
    case 'sprt':
      return <SprtView config={config} {...props} />;
    case 'aa':
      return <AaView config={config} {...props} />;
    case 'srm':
      return <SrmView config={config} {...props} />;
    case 'cuped':
      return <CupedView config={config} {...props} />;
    case 'novedad':
      return <NoveltyView config={config} {...props} />;
    case 'interferencia':
      return <InterferenceView config={config} {...props} />;
    case 'multivariante':
      return <MultivariateView config={config} {...props} />;
  }
}
