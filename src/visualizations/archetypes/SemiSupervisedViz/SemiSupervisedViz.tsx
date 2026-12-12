import type { VisualizationProps } from '../../types.ts';
import { ActiveLearningView } from './ActiveLearningView.tsx';
import { CoTrainingView } from './CoTrainingView.tsx';
import { PropagationView } from './PropagationView.tsx';
import type { SemiSupervisedConfig } from './schema.ts';
import { SelfTrainingView } from './SelfTrainingView.tsx';
import { WeakSupervisionView } from './WeakSupervisionView.tsx';

/**
 * Learning with few or imperfect labels on two-class data in the plane:
 * self-training with pseudo labels, label propagation on a similarity graph,
 * co-training with two views, active learning by uncertainty sampling and
 * weak supervision with heuristic labeling functions.
 */
export default function SemiSupervisedViz({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as SemiSupervisedConfig;
  const props = { title, conceptId, config };
  switch (config.modo) {
    case 'autoentrenamiento':
      return <SelfTrainingView {...props} />;
    case 'propagacion':
      return <PropagationView {...props} />;
    case 'coentrenamiento':
      return <CoTrainingView {...props} />;
    case 'activo':
      return <ActiveLearningView {...props} />;
    case 'supervision-debil':
      return <WeakSupervisionView {...props} />;
  }
}
