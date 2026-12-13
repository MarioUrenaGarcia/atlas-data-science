import { defaultSeed } from '../../core/defaultSeed.ts';
import type { VisualizationProps } from '../../types.ts';
import { DistributionView } from './DistributionView.tsx';
import { RefinementView } from './RefinementView.tsx';
import type { BrownianLimitConfig } from './schema.ts';

/**
 * Brownian motion as the limit of rescaled random walks: one walk refined
 * inside a fixed Brownian path, and the law of S_n / n^a for many walks.
 */
export default function BrownianLimit({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as BrownianLimitConfig;
  const seed = defaultSeed(conceptId, config.semilla);
  switch (config.modo) {
    case 'refinamiento':
      return <RefinementView title={title} maxLevel={config.nivelMaximo ?? 10} seed={seed} />;
    case 'distribucion':
      return (
        <DistributionView
          title={title}
          law={config.pasos ?? 'signo'}
          exponent={config.exponente ?? 0.5}
          maxLevel={config.nivelMaximo ?? 9}
          walks={config.caminatas ?? 2000}
          seed={seed}
        />
      );
  }
}
