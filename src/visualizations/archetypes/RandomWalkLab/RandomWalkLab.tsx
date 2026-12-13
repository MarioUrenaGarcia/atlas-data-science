import { defaultSeed } from '../../core/defaultSeed.ts';
import type { VisualizationProps } from '../../types.ts';
import { ArcsineView } from './ArcsineView.tsx';
import { BiasView } from './BiasView.tsx';
import { DimensionsView } from './DimensionsView.tsx';
import { GraphWalkView } from './GraphWalkView.tsx';
import { HittingView } from './HittingView.tsx';
import { ParticleView } from './ParticleView.tsx';
import { RecurrenceView } from './RecurrenceView.tsx';
import { RuinView } from './RuinView.tsx';
import type { RandomWalkLabConfig } from './schema.ts';

/** Simple random walks: distribution, drift, recurrence, arcsine law, hitting times, ruin, lattices and graphs. */
export default function RandomWalkLab({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as RandomWalkLabConfig;
  const seed = defaultSeed(conceptId, config.semilla);
  switch (config.modo) {
    case 'particula':
      return (
        <ParticleView
          title={title}
          p={config.p ?? 0.5}
          steps={config.pasos ?? 40}
          walkers={config.caminantes ?? 600}
          seed={seed}
        />
      );
    case 'sesgo':
      return (
        <BiasView
          title={title}
          p={config.p ?? 0.55}
          steps={config.pasos ?? 200}
          paths={config.trayectorias ?? 60}
          seed={seed}
        />
      );
    case 'recurrencia':
      return (
        <RecurrenceView
          title={title}
          steps={config.pasos ?? 2000}
          walkers={config.caminantes ?? 400}
          seed={seed}
        />
      );
    case 'arcoseno':
      return (
        <ArcsineView
          title={title}
          steps={config.pasos ?? 100}
          walks={config.caminatas ?? 1500}
          statistic={config.estadistico ?? 'tiempo-positivo'}
          seed={seed}
        />
      );
    case 'primera-llegada':
      return (
        <HittingView
          title={title}
          level={config.nivel ?? 3}
          p={config.p ?? 0.5}
          horizon={config.horizonte ?? 200}
          walkers={config.caminantes ?? 1000}
          seed={seed}
        />
      );
    case 'ruina':
      return (
        <RuinView
          title={title}
          capital={config.capital ?? 5}
          target={config.meta ?? 10}
          p={config.p ?? 0.5}
          players={config.jugadores ?? 400}
          seed={seed}
        />
      );
    case 'dimensiones':
      return (
        <DimensionsView
          title={title}
          dimension={config.dimension ?? 2}
          steps={config.pasos ?? 5000}
          seed={seed}
        />
      );
    case 'grafo':
      return (
        <GraphWalkView
          title={title}
          graph={config.grafo ?? 'red-social'}
          initial={config.inicial ?? 0}
          seed={seed}
        />
      );
  }
}
