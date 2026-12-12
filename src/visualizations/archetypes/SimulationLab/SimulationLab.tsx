import { defaultSeed } from '../../core/defaultSeed.ts';
import type { VisualizationProps } from '../../types.ts';
import { EventView } from './EventView.tsx';
import { GillespieView } from './GillespieView.tsx';
import { OutputView } from './OutputView.tsx';
import type { SimulationLabConfig } from './schema.ts';
import { VarianceView } from './VarianceView.tsx';

/**
 * Stochastic simulation as a method: the event calendar of a discrete-event
 * simulation, Gillespie's algorithm for reaction systems, variance reduction
 * in Monte Carlo and the analysis of autocorrelated simulation output.
 */
export default function SimulationLab({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as SimulationLabConfig;
  const seed = defaultSeed(conceptId, config.semilla);
  switch (config.modo) {
    case 'eventos':
      return <EventView config={config} title={title} seed={seed} />;
    case 'gillespie':
      return <GillespieView config={config} title={title} seed={seed} />;
    case 'antiteticas':
    case 'control':
    case 'estratificado':
      return <VarianceView method={config.modo} config={config} title={title} seed={seed} />;
    case 'salida':
      return <OutputView config={config} title={title} seed={seed} />;
  }
}
