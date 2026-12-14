import { defaultSeed } from '../../core/defaultSeed.ts';
import type { VisualizationProps } from '../../types.ts';
import { BlackScholesView } from './BlackScholesView.tsx';
import { FeynmanKacView } from './FeynmanKacView.tsx';
import { GirsanovView } from './GirsanovView.tsx';
import type { PricingLabConfig } from './schema.ts';

/**
 * Changes of measure and expectations over Brownian paths: Girsanov's
 * reweighting, the Feynman-Kac representation of a parabolic equation and the
 * Black-Scholes price of a European call against its Monte Carlo estimate.
 */
export default function PricingLab({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as PricingLabConfig;
  const seed = defaultSeed(conceptId, config.semilla);
  switch (config.modo) {
    case 'girsanov':
      return <GirsanovView config={config} title={title} seed={seed} />;
    case 'feynman-kac':
      return <FeynmanKacView config={config} title={title} seed={seed} />;
    case 'black-scholes':
      return <BlackScholesView config={config} title={title} seed={seed} />;
  }
}
