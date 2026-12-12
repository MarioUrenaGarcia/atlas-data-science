import { defaultSeed } from '../../core/defaultSeed.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import type { VisualizationProps } from '../../types.ts';
import { GmmView } from './GmmView.tsx';
import { MEstimatorView } from './MEstimatorView.tsx';
import type { EstimatingEquationsLabConfig } from './schema.ts';

/** Reaction times in tenths of a second, tightly grouped so a single outlier stands out. */
const DEFAULT_DATA = [9.6, 10.2, 9.9, 10.4, 10.1, 9.8, 10.0, 10.3, 9.7];
const DEFAULT_OUTLIER = 20;

/** Estimators defined by estimating equations: robust M-estimates and the generalized method of moments. */
export default function EstimatingEquationsLab({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as EstimatingEquationsLabConfig;
  const seed = useSeed(defaultSeed(conceptId, 'semilla' in config ? config.semilla : undefined));
  switch (config.modo) {
    case 'm-estimador':
      return (
        <MEstimatorView
          title={title}
          data={config.datos ?? DEFAULT_DATA}
          loss={config.perdida ?? 'huber'}
          k={config.k}
          outlier={config.atipico ?? DEFAULT_OUTLIER}
        />
      );
    case 'gmm':
      return (
        <GmmView
          title={title}
          lambda={config.lambda ?? 3}
          nMax={config.nMaximo ?? 1000}
          dispersion={config.dispersion ?? 1}
          seed={seed}
        />
      );
  }
}
