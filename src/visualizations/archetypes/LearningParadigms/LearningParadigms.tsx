import type { VisualizationProps } from '../../types.ts';
import { ClassRegView } from './ClassRegView.tsx';
import { DiscriminativeView } from './DiscriminativeView.tsx';
import { LearnView } from './LearnView.tsx';
import { ReinforcementView } from './ReinforcementView.tsx';
import type { ParadigmsConfig } from './schema.ts';
import { SelfSupervisedView } from './SelfSupervisedView.tsx';
import { SemiSupervisedView } from './SemiSupervisedView.tsx';
import { SupervisedView } from './SupervisedView.tsx';
import { UnsupervisedView } from './UnsupervisedView.tsx';

/**
 * The ways a machine can learn from data: from examples with labels,
 * without labels, with a few labels, with labels taken from the data
 * itself or from rewards, for categories or for numbers, and by modeling
 * the boundary or the classes themselves.
 */
export default function LearningParadigms({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as ParadigmsConfig;
  switch (config.modo) {
    case 'aprender':
      return <LearnView config={config} conceptId={conceptId} title={title} />;
    case 'supervisado':
      return <SupervisedView config={config} conceptId={conceptId} title={title} />;
    case 'no-supervisado':
      return <UnsupervisedView config={config} conceptId={conceptId} title={title} />;
    case 'semisupervisado':
      return <SemiSupervisedView config={config} conceptId={conceptId} title={title} />;
    case 'autosupervisado':
      return <SelfSupervisedView config={config} conceptId={conceptId} title={title} />;
    case 'refuerzo':
      return <ReinforcementView config={config} conceptId={conceptId} title={title} />;
    case 'clasificacion-regresion':
      return <ClassRegView config={config} conceptId={conceptId} title={title} />;
    case 'discriminativo-generativo':
      return <DiscriminativeView config={config} conceptId={conceptId} title={title} />;
  }
}
