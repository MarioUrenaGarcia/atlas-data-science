import type { VisualizationProps } from '../../types.ts';
import { BeliefView } from './BeliefView.tsx';
import { CrfView } from './CrfView.tsx';
import { EliminationView } from './EliminationView.tsx';
import { FactorizationView } from './FactorizationView.tsx';
import { MrfView } from './MrfView.tsx';
import { NetworkView } from './NetworkView.tsx';
import type { GraphicalModelConfig } from './schema.ts';
import { SeparationView } from './SeparationView.tsx';

/** Probabilistic graphical models: factorization, Bayesian networks, d-separation, MRFs, CRFs, belief propagation and elimination. */
export default function GraphicalModelViz({ params, title }: VisualizationProps) {
  const config = params as unknown as GraphicalModelConfig;
  switch (config.modo) {
    case 'factorizacion':
      return <FactorizationView title={title} network={config.red} />;
    case 'red':
      return <NetworkView title={title} network={config.red} evidences={config.evidencias} />;
    case 'dseparacion':
      return (
        <SeparationView title={title} x={config.x} y={config.y} conditions={config.condiciones} />
      );
    case 'mrf':
      return <MrfView title={title} field={config.grafo} coupling={config.acoplamiento} />;
    case 'crf':
      return (
        <CrfView
          title={title}
          words={config.palabras}
          scores={config.puntajes}
          labels={config.etiquetas}
        />
      );
    case 'propagacion':
      return <BeliefView title={title} field={config.grafo} coupling={config.acoplamiento} />;
    case 'eliminacion':
      return (
        <EliminationView
          title={title}
          network={config.red}
          query={config.consulta}
          evidence={config.evidencia}
          order={config.orden}
        />
      );
  }
}
