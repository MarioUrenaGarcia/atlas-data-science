import { defaultSeed } from '../../core/defaultSeed.ts';
import type { VisualizationProps } from '../../types.ts';
import { CompoundView } from './CompoundView.tsx';
import { GapsView } from './GapsView.tsx';
import { HawkesView } from './HawkesView.tsx';
import { InspectionView } from './InspectionView.tsx';
import { MergeSplitView } from './MergeSplitView.tsx';
import { PoissonView } from './PoissonView.tsx';
import { RenewalView } from './RenewalView.tsx';
import type { PointProcessConfig } from './schema.ts';
import { ThinningView } from './ThinningView.tsx';

const DEFAULT_RATES: readonly number[] = [1, 2];
const DEFAULT_PROBABILITIES: readonly number[] = [0.3, 0.7];

/**
 * Point processes on a time line: arrivals fall like drops while counts,
 * gaps, intensities and histograms are built from the simulated runs.
 */
export default function PointProcessTimeline({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as PointProcessConfig;
  const seed = defaultSeed(conceptId, config.semilla);
  switch (config.modo) {
    case 'poisson':
      return (
        <PoissonView
          title={title}
          rate={config.tasa ?? 1}
          horizon={config.horizonte ?? 10}
          runs={config.corridas ?? 200}
          seed={seed}
        />
      );
    case 'entre-llegadas':
      return (
        <GapsView
          title={title}
          rate={config.tasa ?? 1}
          wait={config.espera ?? 0}
          count={config.llegadas ?? 600}
          seed={seed}
        />
      );
    case 'superposicion':
      return (
        <MergeSplitView
          title={title}
          operation={config.operacion ?? 'combinar'}
          rates={config.tasas ?? DEFAULT_RATES}
          rate={config.tasa ?? 3}
          probabilities={config.probabilidades ?? DEFAULT_PROBABILITIES}
          horizon={config.horizonte ?? 10}
          runs={config.corridas ?? 150}
          seed={seed}
        />
      );
    case 'no-homogeneo':
      return (
        <ThinningView
          title={title}
          profile={config.perfil ?? 'senoidal'}
          peak={config.pico ?? 3}
          horizon={config.horizonte ?? 12}
          runs={config.corridas ?? 150}
          seed={seed}
        />
      );
    case 'compuesto':
      return (
        <CompoundView
          title={title}
          rate={config.tasa ?? 1}
          jump={config.salto ?? 'exponencial'}
          mean={config.media ?? 2}
          horizon={config.horizonte ?? 10}
          runs={config.corridas ?? 200}
          seed={seed}
        />
      );
    case 'renovacion':
      return (
        <RenewalView
          title={title}
          law={config.distribucion ?? 'uniforme'}
          mean={config.media ?? 1}
          horizon={config.horizonte ?? 30}
          runs={config.corridas ?? 120}
          seed={seed}
        />
      );
    case 'inspeccion':
      return (
        <InspectionView
          title={title}
          law={config.distribucion ?? 'exponencial'}
          mean={config.media ?? 1}
          inspections={config.inspecciones ?? 400}
          seed={seed}
        />
      );
    case 'hawkes':
      return (
        <HawkesView
          title={title}
          base={config.base ?? 0.5}
          alpha={config.alfa ?? 1.2}
          beta={config.beta ?? 2}
          horizon={config.horizonte ?? 60}
          seed={seed}
        />
      );
  }
}
