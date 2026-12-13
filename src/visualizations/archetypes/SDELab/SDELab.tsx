import { defaultSeed } from '../../core/defaultSeed.ts';
import type { VisualizationProps } from '../../types.ts';
import { CirView } from './CirView.tsx';
import { FokkerPlanckView } from './FokkerPlanckView.tsx';
import type { SDELabConfig } from './schema.ts';
import { SchemesView } from './SchemesView.tsx';
import { SdeView } from './SdeView.tsx';

/**
 * Stochastic differential equations: families of solutions with their
 * evolving density, Euler-Maruyama and Milstein with their convergence
 * orders, the Cox-Ingersoll-Ross process with the Feller condition, and the
 * Fokker-Planck equation against simulated particles.
 */
export default function SDELab({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as SDELabConfig;
  const seed = defaultSeed(conceptId, config.semilla);
  switch (config.modo) {
    case 'ede':
      return <SdeView config={config} title={title} seed={seed} />;
    case 'esquemas':
      return <SchemesView config={config} title={title} seed={seed} />;
    case 'cir':
      return <CirView config={config} title={title} seed={seed} />;
    case 'fokker-planck':
      return <FokkerPlanckView config={config} title={title} seed={seed} />;
  }
}
