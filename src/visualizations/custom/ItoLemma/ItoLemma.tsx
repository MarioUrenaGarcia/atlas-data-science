import { defaultSeed } from '../../core/defaultSeed.ts';
import type { VisualizationProps } from '../../types.ts';
import { IntegralView } from './IntegralView.tsx';
import { LemmaView } from './LemmaView.tsx';
import type { ItoLemmaConfig } from './schema.ts';

/**
 * Stochastic calculus on one Brownian path: Riemann sums of the integral of
 * W dW that depend on the evaluation point, and Itô's formula against the
 * ordinary chain rule.
 */
export default function ItoLemma({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as ItoLemmaConfig;
  const seed = defaultSeed(conceptId, config.semilla);
  switch (config.modo) {
    case 'integral':
      return <IntegralView config={config} title={title} seed={seed} />;
    case 'lema':
      return <LemmaView config={config} title={title} seed={seed} />;
  }
}
