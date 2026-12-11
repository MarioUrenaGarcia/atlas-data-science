import type { VisualizationProps } from '../../types.ts';
import { BoundsView } from './BoundsView.tsx';
import { NoFreeLunchView } from './NoFreeLunchView.tsx';
import { PacView } from './PacView.tsx';
import { RademacherView } from './RademacherView.tsx';
import type { LearningTheoryConfig } from './schema.ts';
import { ShatterView } from './ShatterView.tsx';

/**
 * Statistical learning theory made visible: shattering and the VC
 * dimension, PAC learning of a threshold, Rademacher complexity,
 * generalization bounds against simulation and the no free lunch theorem.
 */
export default function LearningTheoryViz({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as LearningTheoryConfig;
  switch (config.modo) {
    case 'fragmentacion':
      return <ShatterView config={config} title={title} />;
    case 'pac':
      return <PacView config={config} conceptId={conceptId} title={title} />;
    case 'rademacher':
      return <RademacherView config={config} conceptId={conceptId} title={title} />;
    case 'cotas':
      return <BoundsView config={config} conceptId={conceptId} title={title} />;
    case 'no-almuerzo':
      return <NoFreeLunchView config={config} title={title} />;
  }
}
