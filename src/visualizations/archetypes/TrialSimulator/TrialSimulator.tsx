import type { VisualizationProps } from '../../types.ts';
import { BlindingView } from './BlindingView.tsx';
import { ControlView } from './ControlView.tsx';
import { CrossoverView } from './CrossoverView.tsx';
import { NestedView } from './NestedView.tsx';
import { ObservationalView } from './ObservationalView.tsx';
import { RepeatedView } from './RepeatedView.tsx';
import type { TrialSimulatorConfig } from './schema.ts';
import { UnitsView } from './UnitsView.tsx';

/** Simulated studies with people or units that show what each design element protects against. */
export default function TrialSimulator({ params, title, conceptId }: VisualizationProps) {
  const config = params as unknown as TrialSimulatorConfig;
  const props = { title, conceptId };
  switch (config.modo) {
    case 'observacional':
      return <ObservationalView config={config} {...props} />;
    case 'cegamiento':
      return <BlindingView config={config} {...props} />;
    case 'medidas-repetidas':
      return <RepeatedView config={config} {...props} />;
    case 'cruzado':
      return <CrossoverView config={config} {...props} />;
    case 'unidades':
      return <UnitsView config={config} {...props} />;
    case 'anidado':
      return <NestedView config={config} {...props} />;
    case 'control':
      return <ControlView config={config} {...props} />;
  }
}
