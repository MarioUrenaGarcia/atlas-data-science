import { defaultSeed } from '../../core/defaultSeed.ts';
import type { VisualizationProps } from '../../types.ts';
import { CoxView } from './CoxView.tsx';
import { HomogeneousView } from './HomogeneousView.tsx';
import { IntensityView } from './IntensityView.tsx';
import { PatternsView } from './PatternsView.tsx';
import type { SpatialPointConfig } from './schema.ts';

/** Spatial point patterns: homogeneous Poisson, clustered and regular patterns, intensity and Cox processes. */
export default function SpatialPointPattern({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as SpatialPointConfig;
  const seed = defaultSeed(conceptId, config.semilla);
  switch (config.modo) {
    case 'poisson':
      return (
        <HomogeneousView
          title={title}
          expected={config.puntos ?? 120}
          cells={config.celdas ?? 4}
          seed={seed}
        />
      );
    case 'patrones':
      return <PatternsView title={title} expected={config.puntos ?? 120} seed={seed} />;
    case 'intensidad':
      return (
        <IntensityView
          title={title}
          shape={config.forma ?? 'foco'}
          maxRate={config.puntos ?? 300}
          cells={config.celdas ?? 0}
          seed={seed}
        />
      );
    case 'cox':
      return (
        <CoxView
          title={title}
          expected={config.puntos ?? 100}
          bumps={config.focos ?? 4}
          realizations={config.realizaciones ?? 150}
          seed={seed}
        />
      );
  }
}
