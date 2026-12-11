import { defaultSeed } from '../../core/defaultSeed.ts';
import type { VisualizationProps } from '../../types.ts';
import { AbsorptionView } from './AbsorptionView.tsx';
import { ClassesView } from './ClassesView.tsx';
import { ConvergenceView } from './ConvergenceView.tsx';
import { CouplingView } from './CouplingView.tsx';
import { DistributionView } from './DistributionView.tsx';
import { ErgodicView } from './ErgodicView.tsx';
import { HigherOrderView } from './HigherOrderView.tsx';
import { MemoryView } from './MemoryView.tsx';
import { MixingView } from './MixingView.tsx';
import { PeriodView } from './PeriodView.tsx';
import { PowersView } from './PowersView.tsx';
import { ReachView } from './ReachView.tsx';
import { RecurrenceView } from './RecurrenceView.tsx';
import { ReflectedView } from './ReflectedView.tsx';
import { ReversibilityView } from './ReversibilityView.tsx';
import type { MarkovAnalysisConfig } from './schema.ts';

/** Analysis of discrete-time Markov chains: structure, absorption, limits, mixing and variants. */
export default function MarkovAnalysis({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as MarkovAnalysisConfig;
  const seed = defaultSeed(conceptId, config.semilla);
  switch (config.modo) {
    case 'memoria':
      return <MemoryView config={config} title={title} seed={seed} />;
    case 'potencias':
      return <PowersView config={config} title={title} />;
    case 'distribucion':
      return <DistributionView config={config} title={title} seed={seed} />;
    case 'clases':
      return <ClassesView config={config} title={title} />;
    case 'alcance':
      return <ReachView config={config} title={title} />;
    case 'periodo':
      return <PeriodView config={config} title={title} />;
    case 'recurrencia':
      return <RecurrenceView config={config} title={title} seed={seed} />;
    case 'reflejada':
      return <ReflectedView config={config} title={title} seed={seed} />;
    case 'absorcion':
      return <AbsorptionView config={config} title={title} seed={seed} />;
    case 'ergodico':
      return <ErgodicView config={config} title={title} seed={seed} />;
    case 'convergencia':
      return <ConvergenceView config={config} title={title} seed={seed} />;
    case 'mezcla':
      return <MixingView config={config} title={title} seed={seed} />;
    case 'reversibilidad':
      return <ReversibilityView config={config} title={title} seed={seed} />;
    case 'acoplamiento':
      return <CouplingView config={config} title={title} seed={seed} />;
    case 'orden-superior':
      return <HigherOrderView config={config} title={title} seed={seed} />;
  }
}
