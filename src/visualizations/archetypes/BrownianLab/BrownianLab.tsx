import { defaultSeed } from '../../core/defaultSeed.ts';
import type { VisualizationProps } from '../../types.ts';
import { FirstPassageView } from './FirstPassageView.tsx';
import { FractionalView } from './FractionalView.tsx';
import { LevyView } from './LevyView.tsx';
import { PropertiesView } from './PropertiesView.tsx';
import type { BrownianLabConfig } from './schema.ts';
import { VariationView } from './VariationView.tsx';

/**
 * Properties of Brownian paths: self-similar zooms with no derivative,
 * quadratic against total variation over finer partitions, and first passage
 * times with the reflection principle, Lévy processes with jumps and
 * fractional Brownian motion.
 */
export default function BrownianLab({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as BrownianLabConfig;
  const seed = defaultSeed(conceptId, config.semilla);
  switch (config.modo) {
    case 'propiedades':
      return <PropertiesView config={config} title={title} seed={seed} />;
    case 'variacion':
      return <VariationView config={config} title={title} seed={seed} />;
    case 'primer-paso':
      return <FirstPassageView config={config} title={title} seed={seed} />;
    case 'levy':
      return <LevyView config={config} title={title} seed={seed} />;
    case 'fraccional':
      return <FractionalView config={config} title={title} seed={seed} />;
  }
}
