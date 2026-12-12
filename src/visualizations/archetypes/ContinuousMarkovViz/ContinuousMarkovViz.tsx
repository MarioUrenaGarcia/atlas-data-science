import { defaultSeed } from '../../core/defaultSeed.ts';
import type { VisualizationProps } from '../../types.ts';
import { BirthDeathView } from './BirthDeathView.tsx';
import { ClocksView } from './ClocksView.tsx';
import { EmbeddedView } from './EmbeddedView.tsx';
import { HoldingView } from './HoldingView.tsx';
import { KolmogorovView } from './KolmogorovView.tsx';
import type { ContinuousMarkovConfig } from './schema.ts';
import { SemiMarkovView } from './SemiMarkovView.tsx';
import { TrajectoryView } from './TrajectoryView.tsx';

/** Continuous-time Markov chains: paths, generator, holding times, jump chain, Kolmogorov equations and variants. */
export default function ContinuousMarkovViz({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as ContinuousMarkovConfig;
  const seed = defaultSeed(conceptId, config.semilla);
  switch (config.modo) {
    case 'trayectoria':
      return <TrajectoryView config={config} title={title} seed={seed} />;
    case 'relojes':
      return <ClocksView config={config} title={title} seed={seed} />;
    case 'permanencia':
      return <HoldingView config={config} title={title} seed={seed} />;
    case 'embebida':
      return <EmbeddedView config={config} title={title} seed={seed} />;
    case 'kolmogorov':
      return <KolmogorovView config={config} title={title} seed={seed} />;
    case 'nacimiento-muerte':
      return <BirthDeathView config={config} title={title} seed={seed} />;
    case 'semi-markov':
      return <SemiMarkovView config={config} title={title} seed={seed} />;
  }
}
